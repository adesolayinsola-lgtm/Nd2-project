/**
 * @file src/utils/adobeExport.ts
 * @description Real client-side exporters for Adobe Creative Cloud workflows:
 * Acrobat XFDF annotations, Photoshop/Illustrator ExtendScript (.jsx),
 * standalone SVG proof overlays, RFC-4180 CSV review & escrow ledgers,
 * Creative Cloud UXP plugin manifest starter, and real SHA-256 hashing.
 */

import { Project, Asset, Annotation } from '../server/types';

function escapeXml(raw: unknown): string {
  return String(raw ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function escapeJsxString(raw: unknown): string {
  return String(raw ?? '')
    .replace(/\\/g, '\\\\')
    .replace(/"/g, '\\"')
    .replace(/\r?\n/g, '\\n')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
}

function escapeCsvCell(raw: unknown): string {
  const s = String(raw ?? '');
  // Guard against spreadsheet formula injection
  const neutralized = /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
  if (/[",\r\n]/.test(neutralized)) {
    return `"${neutralized.replace(/"/g, '""')}"`;
  }
  return neutralized;
}

function safeFileSlug(name: string): string {
  return (name || 'canvrlab_proof')
    .toLowerCase()
    .replace(/[^a-z0-9_\-]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 64) || 'canvrlab_proof';
}

export function triggerFileDownload(content: string, fileName: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/**
 * Computes a real SHA-256 hex digest using Web Crypto API for an image URL,
 * data URL, or string fallback.
 */
export async function computeAssetSHA256(source: string): Promise<string> {
  if (typeof crypto === 'undefined' || !crypto.subtle) {
    return 'unavailable-in-insecure-context';
  }
  try {
    let buffer: ArrayBuffer;
    if (source.startsWith('data:')) {
      const commaIdx = source.indexOf(',');
      const meta = source.slice(0, commaIdx);
      const data = source.slice(commaIdx + 1);
      if (meta.includes(';base64')) {
        const binary = atob(data);
        const bytes = new Uint8Array(binary.length);
        for (let i = 0; i < binary.length; i++) {
          bytes[i] = binary.charCodeAt(i);
        }
        buffer = bytes.buffer;
      } else {
        buffer = new TextEncoder().encode(decodeURIComponent(data)).buffer;
      }
    } else if (source.startsWith('http://') || source.startsWith('https://')) {
      try {
        const res = await fetch(source, { mode: 'cors' });
        if (res.ok) {
          buffer = await res.arrayBuffer();
        } else {
          buffer = new TextEncoder().encode(source).buffer;
        }
      } catch {
        buffer = new TextEncoder().encode(source).buffer;
      }
    } else {
      buffer = new TextEncoder().encode(source).buffer;
    }

    const digest = await crypto.subtle.digest('SHA-256', buffer);
    return Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  } catch {
    const fallbackBytes = new TextEncoder().encode(source);
    const digest = await crypto.subtle.digest('SHA-256', fallbackBytes);
    return Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
}

/**
 * Generates an Adobe Acrobat XFDF XML annotation file that imports pushpin
 * markers and threaded comments straight onto the matching PDF deliverable.
 */
export function generateAcrobatXFDF(project: Project, asset: Asset): { content: string; fileName: string } {
  const widthPt = Math.max(100, Number(asset.metadata?.dimensions?.width) || 1200);
  const heightPt = Math.max(100, Number(asset.metadata?.dimensions?.height) || 800);
  const anns: Annotation[] = asset.annotations || [];
  const pdfNow = new Date().toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';

  const annotNodes = anns.map((ann) => {
    const x = Math.max(0, Math.min(widthPt, (ann.coord_x / 100) * widthPt));
    // PDF coordinate origin is bottom-left
    const y = Math.max(0, Math.min(heightPt, ((100 - ann.coord_y) / 100) * heightPt));
    const color = ann.is_resolved ? '#10B981' : ann.priority === 'urgent' ? '#EF4444' : '#F97316';
    const summaryLines = (ann.comments || []).map(
      (c) => `[${c.author_name}${c.is_client ? ' · Client' : ''}] ${c.message}`
    );
    const bodyText = `#${ann.pin_number} (${ann.category.toUpperCase()} · ${ann.priority.toUpperCase()} · ${ann.resolution_status})\n${summaryLines.join('\n')}`;

    if (ann.markup_type === 'box' && ann.box_width && ann.box_height) {
      const right = Math.min(widthPt, x + (ann.box_width / 100) * widthPt);
      const bottom = Math.max(0, y - (ann.box_height / 100) * heightPt);
      return `    <square color="${color}" date="D:${pdfNow}" flags="print" name="${escapeXml(ann.id)}" page="0" rect="${x.toFixed(2)},${bottom.toFixed(2)},${right.toFixed(2)},${y.toFixed(2)}" title="${escapeXml(ann.created_by)}" subject="${escapeXml(`CanvrLab Pin #${ann.pin_number} - ${ann.category}`)}">
      <contents>${escapeXml(bodyText)}</contents>
    </square>`;
    }

    return `    <text color="${color}" date="D:${pdfNow}" flags="print,nozoom,norotate" name="${escapeXml(ann.id)}" page="0" rect="${x.toFixed(2)},${Math.max(0, y - 24).toFixed(2)},${Math.min(widthPt, x + 24).toFixed(2)},${y.toFixed(2)}" icon="Comment" title="${escapeXml(ann.created_by)}" subject="${escapeXml(`CanvrLab Pin #${ann.pin_number} - ${ann.category}`)}">
      <contents>${escapeXml(bodyText)}</contents>
    </text>`;
  });

  const content = `<?xml version="1.0" encoding="UTF-8"?>
<xfdf xmlns="http://ns.adobe.com/xfdf/" xml:space="preserve">
  <f href="${escapeXml(asset.file_name)}"/>
  <annots>
${annotNodes.join('\n')}
  </annots>
</xfdf>
`;
  return {
    content,
    fileName: `${safeFileSlug(project.title)}_${safeFileSlug(asset.version_label)}.xfdf`,
  };
}

/**
 * Generates a runnable Adobe Photoshop & Illustrator ExtendScript (.jsx)
 * that creates a dedicated non-destructive "CanvrLab Review Pins" layer
 * with exact artboard markers and revision notes.
 */
export function generateAdobeExtendScriptJSX(project: Project, asset: Asset): { content: string; fileName: string } {
  const pinsJson = JSON.stringify(
    (asset.annotations || []).map((ann) => ({
      num: ann.pin_number,
      xPct: ann.coord_x,
      yPct: ann.coord_y,
      category: ann.category,
      priority: ann.priority,
      status: ann.resolution_status,
      author: ann.created_by,
      note: (ann.comments && ann.comments[0]?.message) || 'Revision marker',
    })),
    null,
    2
  );

  const content = `// CanvrLab Adobe Photoshop / Illustrator Review Pins Script
// Project: ${escapeJsxString(project.title)} (${escapeJsxString(asset.version_label)})
// Asset:   ${escapeJsxString(asset.file_name)}
// Run via: File -> Scripts -> Browse... (Photoshop or Illustrator)

#target photoshop, illustrator

(function () {
  var PINS = ${pinsJson};
  var LAYER_NAME = "CanvrLab Pins (${escapeJsxString(asset.version_label)})";

  if (typeof app === "undefined" || app.documents.length === 0) {
    alert("Open ${escapeJsxString(asset.file_name)} before running this CanvrLab script.");
    return;
  }

  var doc = app.activeDocument;
  var appName = (app.name || "").toLowerCase();

  if (appName.indexOf("photoshop") !== -1) {
    var origUnits = app.preferences.rulerUnits;
    app.preferences.rulerUnits = Units.PIXELS;
    try {
      var w = doc.width.as("px");
      var h = doc.height.as("px");
      var group = doc.layerSets.add();
      group.name = LAYER_NAME;

      for (var i = 0; i < PINS.length; i++) {
        var p = PINS[i];
        var px = Math.round((p.xPct / 100) * w);
        var py = Math.round((p.yPct / 100) * h);
        var tLayer = group.artLayers.add();
        tLayer.kind = LayerKind.TEXT;
        tLayer.name = "Pin #" + p.num + " [" + p.category + "]";
        var ti = tLayer.textItem;
        ti.contents = "#" + p.num + " (" + p.status + "): " + p.note;
        ti.position = [px, py];
        ti.size = Math.max(12, Math.round(Math.min(w, h) * 0.016));
      }
      alert("CanvrLab added " + PINS.length + " review pin notes inside layer group '" + LAYER_NAME + "'.");
    } finally {
      app.preferences.rulerUnits = origUnits;
    }
  } else if (appName.indexOf("illustrator") !== -1) {
    var ab = doc.artboards[doc.artboards.getActiveArtboardIndex()].artboardRect;
    var left = ab[0];
    var top = ab[1];
    var abW = ab[2] - ab[0];
    var abH = ab[1] - ab[3];

    var layer = doc.layers.add();
    layer.name = LAYER_NAME;

    var pinColor = new RGBColor();
    pinColor.red = 249;
    pinColor.green = 115;
    pinColor.blue = 22;

    for (var j = 0; j < PINS.length; j++) {
      var item = PINS[j];
      var x = left + (item.xPct / 100) * abW;
      var y = top - (item.yPct / 100) * abH;

      var marker = layer.pathItems.ellipse(y + 10, x - 10, 20, 20);
      marker.filled = true;
      marker.fillColor = pinColor;
      marker.stroked = false;

      var tf = layer.textFrames.add();
      tf.contents = "#" + item.num + " [" + item.priority.toUpperCase() + "] " + item.note;
      tf.top = y + 8;
      tf.left = x + 16;
      tf.textRange.characterAttributes.size = 11;
    }
    alert("CanvrLab placed " + PINS.length + " review pins on layer '" + LAYER_NAME + "'.");
  }
})();
`;

  return {
    content,
    fileName: `${safeFileSlug(project.title)}_${safeFileSlug(asset.version_label)}_pins.jsx`,
  };
}

/**
 * Generates a standalone vector SVG overlay with numbered pins, bounding boxes,
 * freehand strokes, and a clean right-hand legend ready to drop onto Illustrator,
 * InDesign, XD, or Figma.
 */
export function generateProofOverlaySVG(project: Project, asset: Asset): { content: string; fileName: string } {
  const width = Math.max(400, Number(asset.metadata?.dimensions?.width) || 1200);
  const height = Math.max(300, Number(asset.metadata?.dimensions?.height) || 800);
  const legendWidth = 360;
  const totalWidth = width + legendWidth;
  const anns: Annotation[] = asset.annotations || [];

  const markersSvg = anns
    .map((ann) => {
      const cx = (ann.coord_x / 100) * width;
      const cy = (ann.coord_y / 100) * height;
      const fill = ann.is_resolved ? '#10B981' : ann.priority === 'urgent' ? '#EF4444' : '#F97316';
      let extra = '';
      if (ann.markup_type === 'box' && ann.box_width && ann.box_height) {
        extra = `<rect x="${cx.toFixed(1)}" y="${cy.toFixed(1)}" width="${((ann.box_width / 100) * width).toFixed(1)}" height="${((ann.box_height / 100) * height).toFixed(1)}" fill="${fill}" fill-opacity="0.12" stroke="${fill}" stroke-width="2" rx="4"/>`;
      }
      return `${extra}
    <g transform="translate(${cx.toFixed(1)}, ${cy.toFixed(1)})">
      <circle r="15" fill="${fill}" stroke="#FFFFFF" stroke-width="2.5"/>
      <text y="5" text-anchor="middle" fill="#FFFFFF" font-family="system-ui, sans-serif" font-size="13" font-weight="700">${ann.pin_number}</text>
    </g>`;
    })
    .join('\n');

  const legendItems = anns
    .map((ann, idx) => {
      const y = 78 + idx * 54;
      const note = ((ann.comments && ann.comments[0]?.message) || 'Revision note').slice(0, 56);
      const fill = ann.is_resolved ? '#10B981' : ann.priority === 'urgent' ? '#EF4444' : '#F97316';
      return `<g transform="translate(${width + 20}, ${y})">
      <circle cx="12" cy="12" r="11" fill="${fill}"/>
      <text x="12" y="16" text-anchor="middle" fill="#FFFFFF" font-family="system-ui, sans-serif" font-size="11" font-weight="700">${ann.pin_number}</text>
      <text x="32" y="10" fill="#1C1917" font-family="system-ui, sans-serif" font-size="11" font-weight="700">${escapeXml(`${ann.category.toUpperCase()} · ${ann.resolution_status}`)}</text>
      <text x="32" y="27" fill="#57534E" font-family="system-ui, sans-serif" font-size="11">${escapeXml(note)}</text>
    </g>`;
    })
    .join('\n');

  const content = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${totalWidth} ${Math.max(height, 100 + anns.length * 54)}" width="${totalWidth}" height="${Math.max(height, 100 + anns.length * 54)}">
  <rect width="${width}" height="${height}" fill="none" stroke="#F97316" stroke-width="2" stroke-dasharray="8 6"/>
  ${markersSvg}
  <rect x="${width}" y="0" width="${legendWidth}" height="${Math.max(height, 100 + anns.length * 54)}" fill="#FAF9F6"/>
  <line x1="${width}" y1="0" x2="${width}" y2="${Math.max(height, 100 + anns.length * 54)}" stroke="#E7E5E4" stroke-width="2"/>
  <text x="${width + 20}" y="32" fill="#1C1917" font-family="system-ui, sans-serif" font-size="16" font-weight="800">${escapeXml(project.title)}</text>
  <text x="${width + 20}" y="52" fill="#78716C" font-family="monospace" font-size="11">${escapeXml(`${asset.version_label} · ${anns.length} review pins`)}</text>
  ${legendItems}
</svg>
`;
  return {
    content,
    fileName: `${safeFileSlug(project.title)}_${safeFileSlug(asset.version_label)}_overlay.svg`,
  };
}

/**
 * Generates an RFC-4180 CSV spreadsheet of every review annotation and thread.
 */
export function generateReviewCSV(project: Project, asset: Asset): { content: string; fileName: string } {
  const headers = [
    'Pin #',
    'Markup Type',
    'Category',
    'Priority',
    'Status',
    'Coord X (%)',
    'Coord Y (%)',
    'Created By',
    'Created At',
    'Initial Note',
    'Replies Count',
  ];
  const rows = (asset.annotations || []).map((ann) => [
    ann.pin_number,
    ann.markup_type,
    ann.category,
    ann.priority,
    ann.resolution_status,
    ann.coord_x.toFixed(2),
    ann.coord_y.toFixed(2),
    ann.created_by,
    ann.created_at,
    ann.comments?.[0]?.message || '',
    Math.max(0, (ann.comments?.length || 1) - 1),
  ]);
  const content = [headers, ...rows]
    .map((row) => row.map(escapeCsvCell).join(','))
    .join('\r\n');
  return {
    content,
    fileName: `${safeFileSlug(project.title)}_${safeFileSlug(asset.version_label)}_pins.csv`,
  };
}

/**
 * Generates an RFC-4180 CSV export of the project's milestone escrow ledger.
 */
export function generateEscrowLedgerCSV(project: Project): { content: string; fileName: string } {
  const headers = ['Transaction ID', 'Project', 'Client', 'Amount', 'Currency', 'Status', 'Reference Hash', 'Signature', 'Notes', 'Timestamp'];
  const txs = project.escrow_transactions || [];
  const rows =
    txs.length > 0
      ? txs.map((tx) => [
          tx.id,
          project.title,
          tx.client_name || project.client_name,
          tx.amount,
          tx.currency || 'NGN',
          tx.status,
          tx.tx_hash,
          tx.signature || '',
          tx.notes || '',
          tx.timestamp,
        ])
      : [[
          `vault_${project.id}`,
          project.title,
          project.client_name,
          project.escrow_amount,
          'NGN',
          project.escrow_status,
          project.escrow_tx_hash || '',
          '',
          'Milestone contract summary',
          project.created_at,
        ]];

  const content = [headers, ...rows]
    .map((row) => row.map(escapeCsvCell).join(','))
    .join('\r\n');
  return {
    content,
    fileName: `${safeFileSlug(project.title)}_escrow_ledger.csv`,
  };
}

/**
 * Generates a Creative Cloud UXP plugin manifest.json starter pre-configured
 * with the live CanvrLab origin for Photoshop & XD panel extensions.
 */
export function generateAdobeUXPManifest(project: Project, appOrigin: string): { content: string; fileName: string } {
  const safeOrigin = /^https?:\/\//i.test(appOrigin) ? appOrigin : 'https://canvrlab.app';
  const manifest = {
    id: 'com.canvrlab.proofing.panel',
    name: 'CanvrLab Proofing Sync',
    version: '1.0.0',
    main: 'index.html',
    host: [
      { app: 'PS', minVersion: '24.0.0' },
      { app: 'AI', minVersion: '27.0.0' },
      { app: 'XD', minVersion: '50.0.0' },
    ],
    manifestVersion: 5,
    entrypoints: [
      {
        type: 'panel',
        id: 'canvrlabPanel',
        label: { default: 'CanvrLab Review' },
        minimumSize: { width: 280, height: 380 },
        maximumSize: { width: 900, height: 1200 },
        preferredDockedSize: { width: 320, height: 540 },
      },
    ],
    requiredPermissions: {
      network: {
        domains: [safeOrigin],
      },
      localFileSystem: 'request',
    },
    canvrlabProject: {
      projectId: project.id,
      title: project.title,
      reviewEndpoint: `${safeOrigin}/?review=${encodeURIComponent(project.id)}&token=${encodeURIComponent(project.guest_token)}`,
    },
  };
  return {
    content: JSON.stringify(manifest, null, 2),
    fileName: `canvrlab_uxp_manifest_${safeFileSlug(project.title)}.json`,
  };
}
