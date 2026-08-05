import { renderHook, waitFor } from '@testing-library/react';

import { type DataSourceInstanceSettings } from '@grafana/data';
import { type TraceToLogsData } from '@grafana/o11y-ds-frontend';
import { getDataSourceInstanceSettings } from '@grafana/runtime';

import { type TraceSpan } from './components/types/trace';
import { useTraceToLogsForSpan } from './useTraceToLogsForSpan';

jest.mock('@grafana/runtime', () => ({
  ...jest.requireActual('@grafana/runtime'),
  getDataSourceInstanceSettings: jest.fn(),
}));

const settingsByUid: Record<string, Partial<DataSourceInstanceSettings<TraceToLogsData>>> = {
  tempoA: {
    uid: 'tempoA',
    type: 'tempo',
    jsonData: { tracesToLogsV2: { customQuery: false, datasourceUid: 'lokiA' } },
  },
  tempoB: {
    uid: 'tempoB',
    type: 'tempo',
    jsonData: { tracesToLogsV2: { customQuery: false, datasourceUid: 'lokiB' } },
  },
  tempoUnlinked: { uid: 'tempoUnlinked', type: 'tempo', jsonData: {} },
  lokiA: { uid: 'lokiA', name: 'lokiA', type: 'loki' },
  lokiB: { uid: 'lokiB', name: 'lokiB', type: 'loki' },
};

const span = (dataFrameIndex?: number) => ({ dataFrameIndex }) as TraceSpan;

describe('useTraceToLogsForSpan', () => {
  beforeEach(() => {
    jest
      .mocked(getDataSourceInstanceSettings)
      .mockImplementation(async (uid) =>
        typeof uid === 'string' ? (settingsByUid[uid] as unknown as DataSourceInstanceSettings) : undefined
      );
  });

  it('does not resolve anything when all frames come from a single datasource', () => {
    const { result } = renderHook(() => useTraceToLogsForSpan(['tempoA', 'tempoA']));

    expect(result.current).toBeUndefined();
    expect(getDataSourceInstanceSettings).not.toHaveBeenCalled();
  });

  it("resolves each span's logs datasource from the tracing datasource of its frame", async () => {
    const uids = ['tempoA', 'tempoB', 'tempoUnlinked'];
    const { result } = renderHook(() => useTraceToLogsForSpan(uids));

    await waitFor(() => expect(result.current).toBeDefined());

    expect(result.current!(span(0))?.logsDataSourceSettings?.uid).toBe('lokiA');
    expect(result.current!(span(1))?.logsDataSourceSettings?.uid).toBe('lokiB');
    // Falls back to the viewing datasource's config when the span's datasource has no trace to logs link.
    expect(result.current!(span(2))).toBeUndefined();
    expect(result.current!(span(undefined))).toBeUndefined();
  });
});
