import { useEffect, useMemo, useState } from 'react';

import { getTraceToLogsOptions, type TraceToLogsData } from '@grafana/o11y-ds-frontend';
import { getDataSourceInstanceSettings } from '@grafana/runtime';

import { type TraceSpan } from './components/types/trace';
import { type GetTraceToLogsForSpan, type SpanTraceToLogs } from './createSpanLink';

export async function loadTraceToLogsByDataSourceUid(
  uids: Array<string | undefined>
): Promise<Record<string, SpanTraceToLogs>> {
  const uniqueUids = [...new Set(uids.filter((uid): uid is string => Boolean(uid)))];
  const entries = await Promise.all(
    uniqueUids.map(async (uid): Promise<[string, SpanTraceToLogs]> => {
      const traceSettings = await getDataSourceInstanceSettings(uid);
      const traceToLogsData: TraceToLogsData | undefined = traceSettings?.jsonData;
      const traceToLogsOptions = getTraceToLogsOptions(traceToLogsData);
      const logsDataSourceSettings = traceToLogsOptions?.datasourceUid
        ? await getDataSourceInstanceSettings(traceToLogsOptions.datasourceUid)
        : undefined;
      return [uid, { traceToLogsOptions, logsDataSourceSettings }];
    })
  );
  return Object.fromEntries(entries);
}

/**
 * When a trace is assembled from frames returned by more than one tracing datasource (e.g. a Mixed datasource panel),
 * resolves each span's own trace to logs configuration so its "Related logs" link targets the logs datasource linked
 * to the datasource that returned the span, rather than the one used to view the trace.
 */
export function useTraceToLogsForSpan(
  dataFrameDataSourceUids: Array<string | undefined> | undefined
): GetTraceToLogsForSpan | undefined {
  const [byUid, setByUid] = useState<Record<string, SpanTraceToLogs>>();
  const uidsKey = JSON.stringify(dataFrameDataSourceUids ?? null);

  useEffect(() => {
    const uniqueUids = new Set(dataFrameDataSourceUids?.filter(Boolean));
    // Spans only carry a dataFrameIndex when the trace spans multiple frames, so there is nothing to resolve unless
    // those frames come from more than one datasource.
    if (!dataFrameDataSourceUids || uniqueUids.size < 2) {
      setByUid(undefined);
      return;
    }
    let cancelled = false;
    loadTraceToLogsByDataSourceUid(dataFrameDataSourceUids).then((result) => {
      if (!cancelled) {
        setByUid(result);
      }
    });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [uidsKey]);

  return useMemo(() => {
    if (!byUid || !dataFrameDataSourceUids) {
      return undefined;
    }
    return (span: TraceSpan): SpanTraceToLogs | undefined => {
      const uid = span.dataFrameIndex === undefined ? undefined : dataFrameDataSourceUids[span.dataFrameIndex];
      const resolved = uid ? byUid[uid] : undefined;
      // Unconfigured datasources fall back to the trace to logs config of the datasource viewing the trace.
      return resolved?.traceToLogsOptions ? resolved : undefined;
    };
  }, [byUid, dataFrameDataSourceUids]);
}
