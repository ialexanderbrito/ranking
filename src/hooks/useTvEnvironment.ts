import { useCallback, useEffect, useState } from 'react';

import type { TvOverride } from '@/lib/tvDetection';
import {
  detectSmartTvEnvironment,
  loadTvSessionOverride,
  readTvQueryOverride,
  saveTvSessionOverride,
} from '@/lib/tvDetection';

export interface TvEnvironment {
  /** True when the browser/OS was automatically recognized as a Smart TV. */
  isDetectedTv: boolean;
  /** True when the simplified TV Home & 10-foot UI should be active. */
  isTvUiActive: boolean;
  /** Switch between the TV UI and the standard full UI. */
  setTvUiActive: (active: boolean) => void;
}

export function useTvEnvironment(forceScaling = false): TvEnvironment {
  const [isDetectedTv] = useState<boolean>(() => detectSmartTvEnvironment());
  const [override, setOverride] = useState<TvOverride>(() => {
    const queryOverride = readTvQueryOverride();
    if (queryOverride) {
      saveTvSessionOverride(queryOverride);
      return queryOverride;
    }
    return loadTvSessionOverride();
  });

  let isTvUiActive = isDetectedTv;
  if (override === 'force') {
    isTvUiActive = true;
  } else if (override === 'off') {
    isTvUiActive = false;
  }

  const setTvUiActive = useCallback(
    (active: boolean) => {
      let next: TvOverride = 'auto';
      if (active !== isDetectedTv) {
        next = active ? 'force' : 'off';
      }
      setOverride(next);
      saveTvSessionOverride(next);
    },
    [isDetectedTv],
  );

  const shouldScaleForTv = isTvUiActive || forceScaling;

  useEffect(() => {
    if (typeof document === 'undefined') return;
    const root = document.documentElement;
    if (shouldScaleForTv) {
      root.setAttribute('data-tv', 'true');
    } else {
      root.removeAttribute('data-tv');
    }
    return () => {
      root.removeAttribute('data-tv');
    };
  }, [shouldScaleForTv]);

  return {
    isDetectedTv,
    isTvUiActive,
    setTvUiActive,
  };
}
