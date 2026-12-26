import { render, screen } from '@testing-library/react';

import { config } from '@grafana/runtime';

import { EnvironmentBadge } from './EnvironmentBadge';

describe('EnvironmentBadge', () => {
  const { environmentName, environmentColor } = config;

  afterEach(() => {
    config.environmentName = environmentName;
    config.environmentColor = environmentColor;
  });

  it('renders nothing when no environment name is configured', () => {
    config.environmentName = '';
    config.environmentColor = '#447a50';

    const { container } = render(<EnvironmentBadge />);

    expect(container).toBeEmptyDOMElement();
  });

  it('shows the name on the configured color and does not shrink', () => {
    config.environmentName = 'Staging';
    config.environmentColor = '#447a50';

    render(<EnvironmentBadge />);

    expect(screen.getByText('Staging')).toHaveStyle({
      background: '#447a50',
      color: '#ffffff',
      flexShrink: 0,
      whiteSpace: 'nowrap',
    });
  });

  it('uses dark text on a light color', () => {
    config.environmentName = 'Dev';
    config.environmentColor = '#ffee88';

    render(<EnvironmentBadge />);

    expect(screen.getByText('Dev')).toHaveStyle({ color: '#000000' });
  });

  it('still shows the name when no color is configured', () => {
    config.environmentName = 'Prod';
    config.environmentColor = '';

    render(<EnvironmentBadge />);

    expect(screen.getByText('Prod')).toBeInTheDocument();
  });
});
