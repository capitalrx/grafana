import { css } from '@emotion/css';

import { type GrafanaTheme2 } from '@grafana/data';
import { config } from '@grafana/runtime';
import { useStyles2 } from '@grafana/ui';

export function EnvironmentBadge() {
  const { environmentName, environmentColor } = config;
  const styles = useStyles2(getStyles, environmentColor);

  if (!environmentName) {
    return null;
  }

  return <div className={styles.badge}>{environmentName}</div>;
}

const getStyles = (theme: GrafanaTheme2, color: string) => {
  const background = color || theme.colors.secondary.main;

  return {
    badge: css({
      flexShrink: 0,
      whiteSpace: 'nowrap',
      marginRight: theme.spacing(0.5),
      padding: theme.spacing(0.25, 1),
      borderRadius: theme.shape.radius.default,
      fontSize: theme.typography.bodySmall.fontSize,
      lineHeight: theme.typography.bodySmall.lineHeight,
      fontWeight: theme.typography.fontWeightMedium,
      background,
      color: color ? theme.colors.getContrastText(color) : theme.colors.text.primary,
    }),
  };
};
