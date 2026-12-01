import React, { useState } from 'react';
import { Theme } from '../types/theme';

interface StatusPageProps {
  theme: Theme;
  onGoToDashboard: () => void;
}

export const StatusPage: React.FC<StatusPageProps> = ({
  theme,
  onGoToDashboard,
}) => {
  const isDark = theme === 'dark';
  const [lastChecked] = useState('Just now (Automated 60s probe)');

  const systemServices = [
    { name: 'Core REST & GraphQL API Gateway', uptime: '99.99%', status: 'operational', latency: '24ms' },
    { name: 'Canvas WebSocket Real-time Pushpin Sync', uptime: '100.0%', status: 'operational', latency: '11ms' },
    { name: 'Master Vault File Processing & S3 Pipeline', uptime: '99.98%', status: 'operational', latency: '142ms' },
    { name: 'Milestone Escrow Banking Webhooks (₦ NGN)', uptime: '99.99%', status: 'operational', latency: '48ms' },
    { name: 'Lossless Vector Rasterization & Watermark Engine', uptime: '99.97%', status: 'operational', latency: '68ms' },
    { name: 'Zero-Login Client HMAC Auth Verification', uptime: '100.0%', status: 'operational', latency: '16ms' },
  ];

  const recentIncidents = [
    {
      date: 'October 04, 2026',
      title: 'Scheduled S3 Pipeline Database Migration Completed',
      status: 'RESOLVED',
      duration: '14 mins',
      details: 'Upgraded cross-region master asset replication nodes. All canvas pushpin WebSocket sync streams remained nominal with zero packet loss.',
    },
    {
      date: 'September 22, 2026',
      title: 'Commercial Escrow Webhook Latency Advisory',
      status: 'RESOLVED',
      duration: '8 mins',
      details: 'Intermittent latency on downstream Nigerian banking settlement webhooks. Automated retry queues reconciled all pending milestone fund receipts.',
    },
    {
      date: 'August 18, 2026',
      title: 'Sub-Pixel Canvas Geometry Renderer Optimization',
      status: 'MAINTENANCE',
      duration: '22 mins',
      details: 'Deployed hardware-accelerated SVG transform matrix engine, reducing pan/zoom input latency by 44% across mobile touch devices.',
    },
  ];

  return (
    <div className={`min-h-[calc(100dvh-4rem)] p-4 sm:p-6 lg:p-10 transition-colors ${
      isDark ? 'bg-[#0a0705] text-[#f7f2eb]' : 'bg-[#faf9f6] text-[#1c1611]'
    }`}>
      <div className="max-w-7xl mx-auto space-y-10 sm:space-y-12">
        
        {/* Overall System Health Hero Card */}
        <section className={`p-6 sm:p-10 rounded-[3px] border flex flex-col md:flex-row md:items-center justify-between gap-6 ${
          isDark 
            ? 'bg-[#140f0a] border-stone-800' 
            : 'bg-white border-stone-200 shadow-xs'
        }`}>
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
              <span className="font-mono text-xs font-bold uppercase tracking-wider text-emerald-500">
                ALL SYSTEMS OPERATIONAL
              </span>
            </div>

            <h1 className="text-2xl sm:text-4xl font-heading font-black tracking-tight">
              CanvrLab System Status &amp; Telemetry
            </h1>

            <p className={`text-xs sm:text-sm font-medium ${isDark ? 'text-stone-300' : 'text-stone-600'}`}>
              Real-time operational monitoring of our global canvas WebSocket sync, master vault storage, and escrow webhooks.
            </p>
          </div>

          <div className="flex flex-col items-start md:items-end gap-1 font-mono text-xs">
            <div className="text-2xl sm:text-3xl font-black text-emerald-400">
              99.98%
            </div>
            <div className="text-[11px] opacity-70">
              90-Day Rolling Uptime Average
            </div>
            <div className="text-[10px] text-stone-400 mt-1">
              Checked: {lastChecked}
            </div>
          </div>
        </section>

        {/* 90-Day Uptime Visualization Strip */}
        <section className={`p-6 sm:p-8 rounded-3xl border space-y-4 ${
          isDark ? 'bg-[#140f0a] border-stone-800' : 'bg-white border-stone-200 shadow-xs'
        }`}>
          <div className="flex items-center justify-between text-xs font-mono">
            <span className="font-bold uppercase tracking-wider text-amber-500">
              90-Day Operational Heartbeat
            </span>
            <span className="opacity-70">90 Days Ago &rarr; Today</span>
          </div>

          {/* Continuous green bars */}
          <div className="flex items-center gap-1 w-full overflow-hidden py-1">
            {[...Array(60)].map((_, i) => (
              <div
                key={i}
                className="flex-1 h-8 rounded-sm bg-emerald-500 hover:bg-emerald-400 transition-colors cursor-pointer group relative"
                title={`Day -${60 - i}: 100% Operational`}
              />
            ))}
          </div>

          <div className="flex items-center justify-between text-[11px] font-mono opacity-60">
            <span>0 Outages Detected</span>
            <span>Zero Data Loss SLA Verified</span>
          </div>
        </section>

        {/* Service Components Breakdown */}
        <section className="space-y-4">
          <div className="text-xs font-mono font-bold uppercase tracking-wider text-[#f97316]">
            Component Status Breakdown
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {systemServices.map((service, idx) => (
              <div
                key={idx}
                className={`p-5 rounded-2xl border flex items-center justify-between gap-4 transition-all ${
                  isDark ? 'bg-[#140f0a] border-stone-800' : 'bg-white border-stone-200 shadow-2xs'
                }`}
              >
                <div className="space-y-1">
                  <div className="font-heading font-black text-xs sm:text-sm">
                    {service.name}
                  </div>
                  <div className="flex items-center gap-3 text-[11px] font-mono opacity-70">
                    <span>Uptime: {service.uptime}</span>
                    <span>&bull;</span>
                    <span>Latency: {service.latency}</span>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 text-[10px] font-heading font-bold shrink-0">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                  <span>Online</span>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Incident History Log */}
        <section className={`p-6 sm:p-8 rounded-3xl border space-y-6 ${
          isDark ? 'bg-[#140f0a] border-stone-800' : 'bg-white border-stone-200 shadow-xs'
        }`}>
          <div className="space-y-1">
            <h2 className="text-lg sm:text-xl font-heading font-black tracking-tight">
              Incident &amp; Maintenance Log History
            </h2>
            <p className={`text-xs font-medium ${isDark ? 'text-stone-300' : 'text-stone-600'}`}>
              Transparent post-mortem reports and planned maintenance records.
            </p>
          </div>

          <div className="space-y-4 pt-2">
            {recentIncidents.map((inc, idx) => (
              <div 
                key={idx}
                className={`p-5 rounded-2xl border space-y-2 ${
                  isDark ? 'bg-[#18120c] border-stone-800' : 'bg-stone-50 border-stone-200'
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs font-mono">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-[#f97316]">{inc.date}</span>
                    <span>&bull;</span>
                    <span className="font-medium opacity-80">{inc.duration}</span>
                  </div>
                  <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 w-fit">
                    {inc.status}
                  </span>
                </div>

                <div className={`font-heading font-black text-sm ${isDark ? 'text-stone-100' : 'text-stone-900'}`}>
                  {inc.title}
                </div>

                <p className={`text-xs font-medium leading-relaxed ${isDark ? 'text-stone-300' : 'text-stone-600'}`}>
                  {inc.details}
                </p>
              </div>
            ))}
          </div>
        </section>

      </div>
    </div>
  );
};
