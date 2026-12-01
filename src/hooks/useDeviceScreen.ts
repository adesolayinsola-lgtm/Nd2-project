import { useState, useEffect, useCallback } from 'react';

export type DeviceType = 'mobile' | 'tablet' | 'desktop';
export type ScreenOrientation = 'portrait' | 'landscape';

export interface DeviceInfo {
  deviceType: DeviceType;
  isMobile: boolean;
  isSmallMobile: boolean;
  isTablet: boolean;
  isDesktop: boolean;
  isTouch: boolean;
  orientation: ScreenOrientation;
  width: number;
  height: number;
  pixelRatio: number;
}

export function useDeviceScreen(): DeviceInfo {
  const getDeviceInfo = useCallback((): DeviceInfo => {
    if (typeof window === 'undefined') {
      return {
        deviceType: 'desktop',
        isMobile: false,
        isSmallMobile: false,
        isTablet: false,
        isDesktop: true,
        isTouch: false,
        orientation: 'landscape',
        width: 1280,
        height: 800,
        pixelRatio: 1,
      };
    }

    const width = window.innerWidth || document.documentElement.clientWidth || document.body.clientWidth;
    const height = window.innerHeight || document.documentElement.clientHeight || document.body.clientHeight;
    
    // User agent heuristics for touch & mobile devices
    const userAgent = navigator.userAgent || '';
    const isMobileUA = /Android|webOS|iPhone|iPod|BlackBerry|IEMobile|Opera Mini/i.test(userAgent);
    const isTabletUA = /iPad|Android(?!.*Mobile)|Tablet/i.test(userAgent);
    const isTouch = 'ontouchstart' in window || navigator.maxTouchPoints > 0;

    let deviceType: DeviceType = 'desktop';
    if (width < 768 || (isMobileUA && width < 1024)) {
      deviceType = 'mobile';
    } else if ((width >= 768 && width < 1024) || isTabletUA) {
      deviceType = 'tablet';
    } else {
      deviceType = 'desktop';
    }

    const isSmallMobile = width < 480;
    const isMobile = deviceType === 'mobile' || width < 768;
    const isTablet = deviceType === 'tablet' || (width >= 768 && width < 1024);
    const isDesktop = deviceType === 'desktop' && width >= 1024;
    const orientation: ScreenOrientation = height > width ? 'portrait' : 'landscape';

    return {
      deviceType,
      isMobile,
      isSmallMobile,
      isTablet,
      isDesktop,
      isTouch,
      orientation,
      width,
      height,
      pixelRatio: window.devicePixelRatio || 1,
    };
  }, []);

  const [deviceInfo, setDeviceInfo] = useState<DeviceInfo>(getDeviceInfo);

  useEffect(() => {
    let timeoutId: number | undefined;

    const handleResizeOrOrientationChange = () => {
      // Debounce slightly for smooth orientation transition
      if (timeoutId) window.clearTimeout(timeoutId);
      timeoutId = window.setTimeout(() => {
        setDeviceInfo(getDeviceInfo());
      }, 50);
    };

    window.addEventListener('resize', handleResizeOrOrientationChange, { passive: true });
    window.addEventListener('orientationchange', handleResizeOrOrientationChange, { passive: true });

    // Initial check in case window changed
    handleResizeOrOrientationChange();

    return () => {
      if (timeoutId) window.clearTimeout(timeoutId);
      window.removeEventListener('resize', handleResizeOrOrientationChange);
      window.removeEventListener('orientationchange', handleResizeOrOrientationChange);
    };
  }, [getDeviceInfo]);

  return deviceInfo;
}
