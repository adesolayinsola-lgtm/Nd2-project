import { useState, useEffect, useCallback } from 'react';

export type DeviceType = 'mobile' | 'tablet' | 'laptop' | 'desktop';
export type ScreenOrientation = 'portrait' | 'landscape';

export interface DeviceScreenDimensions {
  viewportWidth: number;
  viewportHeight: number;
  headerHeight: number;
  pagePaddingX: number;
  pageMaxWidth: string;
  canvasPadding: number;
  canvasMaxWidth: string;
  canvasMaxHeight: string;
  sidebarWidth: number;
  toolbarLayout: 'bottom-dock' | 'left-island';
}

export interface DeviceInfo {
  deviceType: DeviceType;
  isMobile: boolean;
  isSmallMobile: boolean;
  isTablet: boolean;
  isLaptop: boolean;
  isDesktop: boolean;
  isLargeDesktop: boolean;
  isCompactHeight: boolean;
  isTouch: boolean;
  orientation: ScreenOrientation;
  width: number;
  height: number;
  pixelRatio: number;
  dimensions: DeviceScreenDimensions;
}

function buildDeviceInfo(): DeviceInfo {
  if (typeof window === 'undefined') {
    return {
      deviceType: 'laptop',
      isMobile: false,
      isSmallMobile: false,
      isTablet: false,
      isLaptop: true,
      isDesktop: true,
      isLargeDesktop: false,
      isCompactHeight: false,
      isTouch: false,
      orientation: 'landscape',
      width: 1280,
      height: 800,
      pixelRatio: 1,
      dimensions: {
        viewportWidth: 1280,
        viewportHeight: 800,
        headerHeight: 76,
        pagePaddingX: 32,
        pageMaxWidth: '1200px',
        canvasPadding: 32,
        canvasMaxWidth: '82vw',
        canvasMaxHeight: 'calc(100dvh - 8.25rem)',
        sidebarWidth: 352,
        toolbarLayout: 'left-island',
      },
    };
  }

  const vp = window.visualViewport;
  const width = Math.round(
    vp?.width || window.innerWidth || document.documentElement.clientWidth || 1280
  );
  const height = Math.round(
    vp?.height || window.innerHeight || document.documentElement.clientHeight || 800
  );

  const userAgent = navigator.userAgent || '';
  const isMobileUA = /Android|webOS|iPhone|iPod|BlackBerry|IEMobile|Opera Mini/i.test(userAgent);
  const isTabletUA = /iPad|Android(?!.*Mobile)|Tablet/i.test(userAgent);
  const isTouch = 'ontouchstart' in window || navigator.maxTouchPoints > 0;

  let deviceType: DeviceType = 'desktop';
  if (width < 768 || (isMobileUA && width < 900)) {
    deviceType = 'mobile';
  } else if (width < 1024 || (isTabletUA && width < 1180)) {
    deviceType = 'tablet';
  } else if (width < 1440) {
    deviceType = 'laptop';
  } else {
    deviceType = 'desktop';
  }

  const isSmallMobile = width < 420;
  const isMobile = deviceType === 'mobile';
  const isTablet = deviceType === 'tablet';
  const isLaptop = deviceType === 'laptop';
  const isLargeDesktop = deviceType === 'desktop';
  const isDesktop = deviceType === 'laptop' || deviceType === 'desktop';
  const isCompactHeight = height < 760;
  const orientation: ScreenOrientation = height > width ? 'portrait' : 'landscape';

  const dimensions: DeviceScreenDimensions = {
    viewportWidth: width,
    viewportHeight: height,
    headerHeight: isMobile ? 64 : isLaptop ? 76 : 80,
    pagePaddingX: isSmallMobile ? 12 : isMobile ? 16 : isTablet ? 24 : isLaptop ? 32 : 40,
    pageMaxWidth: isMobile || isTablet ? '100%' : isLaptop ? '1200px' : '1280px',
    canvasPadding: isSmallMobile ? 12 : isMobile ? 16 : isTablet ? 28 : isLaptop ? 32 : 48,
    canvasMaxWidth: isMobile ? '94vw' : isTablet ? '88vw' : isLaptop ? '82vw' : '84vw',
    canvasMaxHeight: isMobile
      ? 'calc(100dvh - 14rem)'
      : isCompactHeight
      ? 'calc(100dvh - 8.25rem)'
      : 'calc(100dvh - 7.75rem)',
    sidebarWidth: isMobile ? width : isTablet ? 320 : isLaptop ? 352 : 384,
    toolbarLayout: isMobile ? 'bottom-dock' : 'left-island',
  };

  return {
    deviceType,
    isMobile,
    isSmallMobile,
    isTablet,
    isLaptop,
    isDesktop,
    isLargeDesktop,
    isCompactHeight,
    isTouch,
    orientation,
    width,
    height,
    pixelRatio: window.devicePixelRatio || 1,
    dimensions,
  };
}

export function useDeviceScreen(): DeviceInfo {
  const getDeviceInfo = useCallback((): DeviceInfo => buildDeviceInfo(), []);

  const [deviceInfo, setDeviceInfo] = useState<DeviceInfo>(getDeviceInfo);

  useEffect(() => {
    let timeoutId: number | undefined;

    const syncDocumentAttributes = (info: DeviceInfo) => {
      if (typeof document === 'undefined') return;
      const root = document.documentElement;
      root.dataset.device = info.deviceType;
      root.dataset.orientation = info.orientation;
      root.style.setProperty('--device-vw', `${info.width}px`);
      root.style.setProperty('--device-vh', `${info.height}px`);
      root.style.setProperty('--device-header-h', `${info.dimensions.headerHeight}px`);
      root.style.setProperty('--device-canvas-max-w', info.dimensions.canvasMaxWidth);
      root.style.setProperty('--device-canvas-max-h', info.dimensions.canvasMaxHeight);
      root.style.setProperty('--device-container-max-w', info.dimensions.pageMaxWidth);
    };

    const handleResizeOrOrientationChange = () => {
      if (timeoutId) window.clearTimeout(timeoutId);
      timeoutId = window.setTimeout(() => {
        const next = getDeviceInfo();
        setDeviceInfo(next);
        syncDocumentAttributes(next);
      }, 40);
    };

    syncDocumentAttributes(deviceInfo);

    window.addEventListener('resize', handleResizeOrOrientationChange, { passive: true });
    window.addEventListener('orientationchange', handleResizeOrOrientationChange, { passive: true });
    window.visualViewport?.addEventListener('resize', handleResizeOrOrientationChange, { passive: true });

    return () => {
      if (timeoutId) window.clearTimeout(timeoutId);
      window.removeEventListener('resize', handleResizeOrOrientationChange);
      window.removeEventListener('orientationchange', handleResizeOrOrientationChange);
      window.visualViewport?.removeEventListener('resize', handleResizeOrOrientationChange);
    };
  }, [getDeviceInfo]);

  return deviceInfo;
}
