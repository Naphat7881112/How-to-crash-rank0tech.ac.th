(function (global) {
  "use strict";

  var SVG_NS = "http://www.w3.org/2000/svg";

  var STATUS_COLORS = {
    ok: "#147a56",
    accent: "#141414",
    dns: "#1d4e89",
    warn: "#d98a00",
    error: "#d62828",
    idle: "#9c9487"
  };

  function nodeTheme(status) {
    if (status === "accent") {
      return {
        fill: "#141414",
        stroke: "#141414",
        accent: "#e5a61c",
        dot: "#e5a61c",
        label: "#f7f2e8",
        sub: "#d6cec0",
        clickTag: "#e5a61c",
        barTrack: "#2f2d2a",
        bar: "#e5a61c"
      };
    }
    if (status === "dns") {
      return {
        fill: "#ffffff",
        stroke: "#141414",
        accent: "#1d4e89",
        dot: "#1d4e89",
        label: "#141414",
        sub: "#4a463f",
        clickTag: "#1d4e89",
        barTrack: "#dce6f4",
        bar: "#1d4e89"
      };
    }
    if (status === "error") {
      return {
        fill: "#d62828",
        stroke: "#141414",
        accent: "#141414",
        dot: "#ffffff",
        label: "#ffffff",
        sub: "#ffe3e3",
        clickTag: "#f5df9e",
        barTrack: "#8c1818",
        bar: "#ffffff"
      };
    }
    if (status === "warn") {
      return {
        fill: "#f5df9e",
        stroke: "#141414",
        accent: "#d98a00",
        dot: "#141414",
        label: "#141414",
        sub: "#3d331d",
        clickTag: "#d62828",
        barTrack: "#d8c796",
        bar: "#b86e00"
      };
    }
    if (status === "ok") {
      return {
        fill: "#ffffff",
        stroke: "#141414",
        accent: "#147a56",
        dot: "#147a56",
        label: "#141414",
        sub: "#4a463f",
        clickTag: "#d62828",
        barTrack: "#ddd6c7",
        bar: "#147a56"
      };
    }
    return {
      fill: "#f4f1ea",
      stroke: "#b5afa4",
      accent: "#9c9487",
      dot: "#9c9487",
      label: "#5d5850",
      sub: "#807a70",
      clickTag: "#1d4e89",
      barTrack: "#e2dcd0",
      bar: "#9c9487"
    };
  }

  function el(tag, attrs, text) {
    var node = document.createElementNS(SVG_NS, tag);
    if (attrs) {
      Object.keys(attrs).forEach(function (k) {
        node.setAttribute(k, String(attrs[k]));
      });
    }
    if (typeof text === "string") {
      node.textContent = text;
    }
    return node;
  }

  function estimateTextWidth(str, fontSize) {
    if (!str) return 40;
    var sum = 0;
    for (var i = 0; i < str.length; i++) {
      var code = str.charCodeAt(i);
      if (code >= 0x0e00 && code <= 0x0e7f) {
        // Thai characters: tone/combining marks add very little horizontal width
        if (
          code === 0x0e31 ||
          (code >= 0x0e34 && code <= 0x0e3a) ||
          (code >= 0x0e47 && code <= 0x0e4e)
        ) {
          sum += fontSize * 0.08;
        } else {
          sum += fontSize * 0.56;
        }
      } else if (code <= 127) {
        sum += fontSize * 0.58;
      } else {
        sum += fontSize * 0.68;
      }
    }
    return Math.ceil(sum);
  }

  function computeNodeSize(node) {
    var compact = node.compact === true;
    var titleW = estimateTextWidth(node.label || "", compact ? 11.8 : 12.5) + (compact ? 34 : 46);
    var subW = estimateTextWidth(node.sub || "", compact ? 10.4 : 11.2) + (compact ? 22 : 28);
    var tagW = node.clickable ? (compact ? 48 : 56) : 0;
    var minW = compact ? 118 : 152;
    var maxW = typeof node.maxW === "number" ? node.maxW : 220;
    var computedW = Math.max(minW, titleW, subW, tagW);
    var w = Math.min(maxW, node.w ? Math.max(node.w, computedW) : computedW);
    var h = typeof node.bar === "number" ? 72 : (node.clickable ? (compact ? 62 : 66) : (compact ? 54 : 58));
    return { w: w, h: h };
  }

  function buildNodeMap(nodes) {
    var map = {};
    nodes.forEach(function (n) {
      var size = computeNodeSize(n);
      map[n.id] = Object.assign({}, n, {
        w: size.w,
        h: size.h,
        halfW: size.w / 2,
        halfH: size.h / 2
      });
    });
    return map;
  }

  function expandBidirectionalEdges(edges) {
    var out = [];
    (edges || []).forEach(function (edge) {
      if (!edge) return;
      if (edge.bidirectional === true) {
        out.push({
          from: edge.from,
          to: edge.to,
          label: edge.label,
          status: edge.status,
          dashed: edge.dashed,
          stepNum: edge.stepNum,
          labelDy: edge.labelDy,
          noArrow: edge.noArrow
        });
        out.push({
          from: edge.to,
          to: edge.from,
          label: edge.reverseLabel || "",
          status: edge.reverseStatus || edge.status,
          dashed: typeof edge.reverseDashed === "boolean" ? edge.reverseDashed : edge.dashed,
          stepNum: edge.reverseStepNum,
          labelDy: edge.reverseLabelDy,
          noArrow: edge.noArrow
        });
      } else {
        out.push(edge);
      }
    });
    return out;
  }

  function canonicalPairKey(aId, bId) {
    return aId < bId ? aId + "<->" + bId : bId + "<->" + aId;
  }

  function groupEdgesByPair(edges) {
    var groups = {};
    edges.forEach(function (edge, idx) {
      var key = canonicalPairKey(edge.from, edge.to);
      if (!groups[key]) groups[key] = [];
      groups[key].push({ edge: edge, index: idx });
    });
    return groups;
  }

  function labelOffsetFor(slotIdx, totalInGroup, explicitDy) {
    if (typeof explicitDy === "number") return explicitDy;
    if (totalInGroup <= 1) return 0;
    if (totalInGroup === 2) return slotIdx === 0 ? -16 : 18;
    if (slotIdx === 0) return -18;
    if (slotIdx === 1) return 19;
    return -34 - (slotIdx - 2) * 16;
  }

  function boxBoundaryPoint(node, tx, ty) {
    var dx = tx - node.x;
    var dy = ty - node.y;
    if (Math.abs(dx) < 0.001 && Math.abs(dy) < 0.001) {
      return { x: node.x, y: node.y };
    }
    var sx = Math.abs(dx) > 0.001 ? node.halfW / Math.abs(dx) : Infinity;
    var sy = Math.abs(dy) > 0.001 ? node.halfH / Math.abs(dy) : Infinity;
    var t = Math.min(sx, sy);
    return { x: node.x + dx * t, y: node.y + dy * t };
  }

  function rayBoxExit(node, ox, oy, dirX, dirY) {
    var maxT = Infinity;
    if (Math.abs(dirX) > 1e-6) {
      var boundX = dirX > 0 ? node.x + node.halfW : node.x - node.halfW;
      var tx = (boundX - ox) / dirX;
      if (tx >= 0 && tx < maxT) maxT = tx;
    }
    if (Math.abs(dirY) > 1e-6) {
      var boundY = dirY > 0 ? node.y + node.halfH : node.y - node.halfH;
      var ty = (boundY - oy) / dirY;
      if (ty >= 0 && ty < maxT) maxT = ty;
    }
    if (!isFinite(maxT)) return { x: ox, y: oy };
    return { x: ox + dirX * maxT, y: oy + dirY * maxT };
  }

  function rectsOverlap(a, b, pad) {
    var p = pad || 0;
    return (
      a.left < b.right + p &&
      a.right > b.left - p &&
      a.top < b.bottom + p &&
      a.bottom > b.top - p
    );
  }

  function clamp(val, minVal, maxVal) {
    return Math.max(minVal, Math.min(maxVal, val));
  }

  function edgeLineOffsetFor(slotIdx, totalInGroup) {
    if (totalInGroup <= 1) return 0;
    if (totalInGroup === 2) return slotIdx === 0 ? -8 : 8;
    return (slotIdx - (totalInGroup - 1) / 2) * 8;
  }

  function segmentIntersectsRect(x1, y1, x2, y2, rect, pad) {
    var p = pad || 0;
    var left = rect.left - p;
    var right = rect.right + p;
    var top = rect.top - p;
    var bottom = rect.bottom + p;
    var dx = x2 - x1;
    var dy = y2 - y1;
    var t0 = 0;
    var t1 = 1;
    var checks = [
      [-dx, x1 - left],
      [dx, right - x1],
      [-dy, y1 - top],
      [dy, bottom - y1]
    ];
    for (var i = 0; i < 4; i++) {
      var pVal = checks[i][0];
      var qVal = checks[i][1];
      if (Math.abs(pVal) < 1e-6) {
        if (qVal < 0) return false;
      } else {
        var r = qVal / pVal;
        if (pVal < 0) {
          if (r > t1) return false;
          if (r > t0) t0 = r;
        } else {
          if (r < t0) return false;
          if (r < t1) t1 = r;
        }
      }
    }
    return t0 <= t1;
  }

  function strokeForStatus(status) {
    if (status === "idle") return "#6b655c";
    return "#141414";
  }

  function edgeColorForStatus(status) {
    if (status === "error") return "#d62828";
    if (status === "warn") return "#d98a00";
    if (status === "dns") return "#1d4e89";
    if (status === "accent") return "#141414";
    if (status === "ok") return "#147a56";
    return "#bfb8aa";
  }

  function edgeColorForStatusKey(status) {
    if (status === "error" || status === "warn" || status === "dns" || status === "accent" || status === "ok") {
      return status;
    }
    return "idle";
  }

  function trText(str) {
    return global.I18N && typeof global.I18N.tr === "function" ? global.I18N.tr(str) : str;
  }

  function render(svgEl, model, options) {
    if (!svgEl || !model) return;
    stopAmbientFlow(svgEl);
    options = options || {};
    var clickableSet = {};
    if (Array.isArray(options.clickableNodes)) {
      options.clickableNodes.forEach(function (id) {
        clickableSet[id] = true;
      });
    }

    while (svgEl.firstChild) {
      svgEl.removeChild(svgEl.firstChild);
    }

    svgEl.setAttribute("viewBox", "0 0 760 360");
    svgEl.setAttribute("role", "img");

    var nodes = (model.nodes || []).map(function (n) {
      var copy = Object.assign({}, n);
      if (typeof copy.label === "string") copy.label = trText(copy.label);
      if (typeof copy.sub === "string") copy.sub = trText(copy.sub);
      if (clickableSet[copy.id]) copy.clickable = true;
      return copy;
    });
    var rawEdges = (model.edges || []).map(function (edge) {
      var eCopy = Object.assign({}, edge);
      if (typeof eCopy.label === "string") eCopy.label = trText(eCopy.label);
      if (typeof eCopy.reverseLabel === "string") eCopy.reverseLabel = trText(eCopy.reverseLabel);
      return eCopy;
    });
    var nodeMap = buildNodeMap(nodes);
    var edges = expandBidirectionalEdges(rawEdges);
    var edgeGroups = groupEdgesByPair(edges);
    var prefix = model.idPrefix || "topo";

    // 0. ClipPath & Marker Arrowhead definitions
    var defs = el("defs");
    ["ok", "accent", "dns", "warn", "error", "idle"].forEach(function (stKey) {
      var marker = el("marker", {
        id: "arrow-" + prefix + "-" + stKey,
        viewBox: "0 0 9 7",
        markerWidth: 9,
        markerHeight: 7,
        refX: 7.5,
        refY: 3.5,
        orient: "auto",
        markerUnits: "userSpaceOnUse"
      });
      marker.appendChild(
        el("path", {
          d: "M 0 0.6 L 8.2 3.5 L 0 6.4 z",
          fill: edgeColorForStatus(stKey)
        })
      );
      defs.appendChild(marker);
    });

    var clipPrefix = "clip-" + prefix + "-";
    Object.keys(nodeMap).forEach(function (id) {
      var n = nodeMap[id];
      var clip = el("clipPath", { id: clipPrefix + id });
      clip.appendChild(
        el("rect", {
          x: n.x - n.halfW + 1,
          y: n.y - n.halfH + 1,
          width: Math.max(20, n.w - 2),
          height: Math.max(20, n.h - 2),
          rx: 2
        })
      );
      defs.appendChild(clip);
    });
    svgEl.appendChild(defs);

    // Layer 1: Optional zone / boundary backdrop (e.g. Stage 3 Reverse Proxy shield)
    if (model.zoneBox) {
      var zb = model.zoneBox;
      var zoneGroup = el("g", { id: "topology-zone-layer" });
      zoneGroup.appendChild(
        el("rect", {
          x: zb.x,
          y: zb.y,
          width: zb.w,
          height: zb.h,
          rx: 4,
          fill: zb.protected ? "rgba(20, 122, 86, 0.08)" : "rgba(214, 40, 40, 0.08)",
          stroke: zb.protected ? "#147a56" : "#d62828",
          "stroke-width": 2,
          "stroke-dasharray": zb.protected ? "7 4" : "5 4"
        })
      );
      if (zb.label) {
        zoneGroup.appendChild(
          el(
            "text",
            {
              x: zb.x + 12,
              y: zb.y + 18,
              fill: zb.protected ? "#147a56" : "#d62828",
              "font-size": "11",
              "font-weight": "700",
              "font-family": "var(--font-sans, sans-serif)"
            },
            trText(zb.label)
          )
        );
      }
      svgEl.appendChild(zoneGroup);
    }

    // Layer 2: Edge paths with trimmed boundaries & directional arrowheads
    var edgeLayer = el("g", { id: "edge-layer" });
    var edgeMeta = [];
    var renderedSegments = [];
    var segCounter = 0;
    Object.keys(edgeGroups).forEach(function (pairKey) {
      var items = edgeGroups[pairKey];
      items.forEach(function (item, slotIdx) {
        var edge = item.edge;
        var a = nodeMap[edge.from];
        var b = nodeMap[edge.to];
        if (!a || !b) return;

        var cMin = a.id < b.id ? a : b;
        var cMax = a.id < b.id ? b : a;
        var cdx = cMax.x - cMin.x;
        var cdy = cMax.y - cMin.y;
        var clen = Math.hypot(cdx, cdy) || 1;
        var unx = -cdy / clen;
        var uny = cdx / clen;
        var lineOff = edgeLineOffsetFor(slotIdx, items.length);
        var nx = unx * lineOff;
        var ny = uny * lineOff;

        var sOx = clamp(a.x + nx, a.x - a.halfW + 3, a.x + a.halfW - 3);
        var sOy = clamp(a.y + ny, a.y - a.halfH + 3, a.y + a.halfH - 3);
        var eOx = clamp(b.x + nx, b.x - b.halfW + 3, b.x + b.halfW - 3);
        var eOy = clamp(b.y + ny, b.y - b.halfH + 3, b.y + b.halfH - 3);

        var segDx = eOx - sOx;
        var segDy = eOy - sOy;
        var segLen = Math.hypot(segDx, segDy) || 1;
        var dirX = segDx / segLen;
        var dirY = segDy / segLen;

        var pStart = rayBoxExit(a, sOx, sOy, dirX, dirY);
        var pEnd = rayBoxExit(b, eOx, eOy, -dirX, -dirY);
        var visLen = Math.hypot(pEnd.x - pStart.x, pEnd.y - pStart.y);
        var retract = edge.noArrow ? 0 : Math.min(2.5, Math.max(0, visLen - 8));

        var x1 = pStart.x;
        var y1 = pStart.y;
        var x2 = pEnd.x - dirX * retract;
        var y2 = pEnd.y - dirY * retract;

        var statusKey = edgeColorForStatusKey(edge.status);
        var lineAttrs = {
          x1: x1.toFixed(1),
          y1: y1.toFixed(1),
          x2: x2.toFixed(1),
          y2: y2.toFixed(1),
          "data-edge-from": edge.from,
          "data-edge-to": edge.to,
          stroke: edgeColorForStatus(edge.status),
          "stroke-width":
            edge.status === "idle"
              ? "1.6"
              : edge.status === "error" || edge.status === "accent" || edge.status === "ok" || edge.status === "dns"
                ? "2.3"
                : "1.9",
          "stroke-linecap": "butt"
        };
        if (!edge.noArrow) {
          lineAttrs["marker-end"] = "url(#arrow-" + prefix + "-" + statusKey + ")";
        }

        var line = el("line", lineAttrs);
        if (edge.status === "idle") {
          line.setAttribute("opacity", "0.48");
        }
        if (edge.dashed) {
          line.setAttribute("stroke-dasharray", "5 4");
        }
        edgeLayer.appendChild(line);

        var segIdx = segCounter++;
        renderedSegments.push({ segIndex: segIdx, x1: x1, y1: y1, x2: x2, y2: y2 });

        if (edge.label) {
          edgeMeta.push({
            a: a,
            b: b,
            mx: (x1 + x2) / 2,
            my: (y1 + y2) / 2,
            label: edge.label,
            stepNum: edge.stepNum,
            status: edge.status,
            segIndex: segIdx,
            slotIdx: slotIdx,
            totalInGroup: items.length,
            preferredDy: labelOffsetFor(slotIdx, items.length, edge.labelDy),
            dx: items.length > 1 ? (slotIdx % 2 === 0 ? -8 : 8) : 0
          });
        }
      });
    });
    svgEl.appendChild(edgeLayer);

    // Layer 3: Packet layer (MUST sit behind opaque node boxes)
    var packetLayer = el("g", { id: "packet-layer" });
    svgEl.appendChild(packetLayer);

    // Layer 4: Opaque Constructivist Node blocks
    var nodeLayer = el("g", { id: "node-layer" });
    Object.keys(nodeMap).forEach(function (id) {
      var n = nodeMap[id];
      var theme = nodeTheme(n.status);

      var group = el("g", {
        class: "topo-node" + (n.clickable ? " is-clickable" : ""),
        "data-node-id": n.id
      });
      if (n.status === "idle") {
        group.setAttribute("opacity", "0.62");
      }

      if (n.clickable) {
        group.setAttribute("role", "button");
        group.setAttribute("tabindex", "0");
        group.setAttribute("aria-label", (n.label || n.id) + " " + trText("(คลิกเพื่อสลับสถานะ)"));
      }

      // Soft drop shadow inside <g> wrapper so group's direct rect child remains the node rect
      var shadowGroup = el("g", { class: "topo-node-shadow" });
      shadowGroup.appendChild(
        el("rect", {
          x: (n.x - n.halfW + 2).toFixed(1),
          y: (n.y - n.halfH + 3).toFixed(1),
          width: n.w,
          height: n.h,
          rx: 3,
          fill: "rgba(20, 20, 20, 0.08)"
        })
      );
      group.appendChild(shadowGroup);

      var rect = el("rect", {
        x: (n.x - n.halfW).toFixed(1),
        y: (n.y - n.halfH).toFixed(1),
        width: n.w,
        height: n.h,
        rx: 3,
        fill: theme.fill,
        stroke: theme.stroke,
        "stroke-width": n.status === "accent" || n.clickable ? "2" : "1.5",
        "data-node-rect": n.id
      });
      group.appendChild(rect);

      var contentGroup = el("g", {
        "clip-path": "url(#" + clipPrefix + n.id + ")"
      });

      var topY = n.y - n.halfH;
      var leftX = n.x - n.halfW;

      contentGroup.appendChild(
        el("rect", {
          x: leftX.toFixed(1),
          y: topY.toFixed(1),
          width: 5,
          height: n.h,
          rx: 0,
          fill: theme.accent,
          "data-node-accent": n.id
        })
      );

      contentGroup.appendChild(
        el("rect", {
          x: (leftX + 13).toFixed(1),
          y: (topY + 14.5).toFixed(1),
          width: 8,
          height: 8,
          rx: 4,
          fill: theme.dot,
          "data-node-dot": n.id
        })
      );

      contentGroup.appendChild(
        el(
          "text",
          {
            x: (leftX + 27).toFixed(1),
            y: (topY + 23).toFixed(1),
            fill: theme.label,
            "font-size": "12.5",
            "font-weight": "700",
            "font-family": "var(--font-sans, sans-serif)",
            "data-node-label": n.id
          },
          n.label || n.id
        )
      );

      if (n.sub) {
        contentGroup.appendChild(
          el(
            "text",
            {
              x: (leftX + 13).toFixed(1),
              y: (topY + 41).toFixed(1),
              fill: theme.sub,
              "font-size": "11.2",
              "font-family": "var(--font-mono, monospace)",
              "data-node-sub": n.id
            },
            n.sub
          )
        );
      }

      if (n.clickable && typeof n.bar !== "number") {
        contentGroup.appendChild(
          el(
            "text",
            {
              x: (n.x + n.halfW - 10).toFixed(1),
              y: (topY + n.h - 9).toFixed(1),
              "text-anchor": "end",
              fill: theme.clickTag,
              "font-size": "10",
              "font-weight": "700",
              "font-family": "var(--font-sans, sans-serif)"
            },
            trText("คลิกสลับ")
          )
        );
      }

      if (typeof n.bar === "number") {
        var barW = Math.max(40, n.w - 26);
        var pct = Math.max(0, Math.min(1, n.bar));
        contentGroup.appendChild(
          el("rect", {
            x: (leftX + 13).toFixed(1),
            y: (topY + 51).toFixed(1),
            width: barW,
            height: 7,
            rx: 0,
            fill: theme.barTrack
          })
        );
        contentGroup.appendChild(
          el("rect", {
            x: (leftX + 13).toFixed(1),
            y: (topY + 51).toFixed(1),
            width: (barW * pct).toFixed(1),
            height: 7,
            rx: 0,
            fill: theme.bar,
            "data-node-bar": n.id,
            "data-bar-max": barW
          })
        );
      }

      group.appendChild(contentGroup);

      if (n.clickable && typeof options.onNodeClick === "function") {
        group.addEventListener("click", function () {
          options.onNodeClick(n.id);
        });
        group.addEventListener("keydown", function (evt) {
          if (evt.key === "Enter" || evt.key === " ") {
            evt.preventDefault();
            options.onNodeClick(n.id);
          }
        });
      }

      nodeLayer.appendChild(group);
    });
    svgEl.appendChild(nodeLayer);

    // Layer 5: Edge label pills rendered AFTER nodeLayer with boundary-gap centering & collision avoidance
    var edgeLabelLayer = el("g", { id: "edge-label-layer" });
    var nodeRects = Object.keys(nodeMap).map(function (id) {
      var n = nodeMap[id];
      return {
        left: n.x - n.halfW,
        right: n.x + n.halfW,
        top: n.y - n.halfH,
        bottom: n.y + n.halfH
      };
    });
    var placedPills = [];

    edgeMeta.forEach(function (meta) {
      var hasStep = typeof meta.stepNum === "number" && meta.stepNum > 0;
      var badgeExtra = hasStep ? 20 : 0;
      var pillW = Math.max(46, estimateTextWidth(meta.label, 11) + 16 + badgeExtra);
      var pillH = hasStep ? 22 : 19;
      var baseX = clamp(meta.mx + meta.dx, 6 + pillW / 2, 754 - pillW / 2);
      var baseY = meta.my;

      var minTop = Math.min(meta.a.y - meta.a.halfH, meta.b.y - meta.b.halfH);
      var maxBottom = Math.max(meta.a.y + meta.a.halfH, meta.b.y + meta.b.halfH);
      var dyCandidates = [
        meta.preferredDy,
        -16,
        18,
        -28,
        30,
        -40,
        42,
        minTop - 15 - baseY,
        maxBottom + 15 - baseY,
        -54,
        56
      ];
      var dxOffsets = [0, -18, 18, -36, 36, -54, 54];

      var chosenX = baseX;
      var chosenY = clamp(baseY + meta.preferredDy, 8 + pillH / 2, 352 - pillH / 2);
      var foundClear = false;
      var fallbackCandidate = null;
      var bestOtherHits = Infinity;

      for (var dxi = 0; dxi < dxOffsets.length && !foundClear; dxi++) {
        var cx = clamp(baseX + dxOffsets[dxi], 6 + pillW / 2, 754 - pillW / 2);
        for (var dyi = 0; dyi < dyCandidates.length; dyi++) {
          var candY = baseY + dyCandidates[dyi];
          if (candY < 6 + pillH / 2 || candY > 354 - pillH / 2) continue;
          var rect = {
            left: cx - pillW / 2,
            right: cx + pillW / 2,
            top: candY - pillH / 2,
            bottom: candY + pillH / 2
          };
          var hitsNode = nodeRects.some(function (nr) {
            return rectsOverlap(rect, nr, 4);
          });
          var hitsPill = placedPills.some(function (pr) {
            return rectsOverlap(rect, pr, 3);
          });
          if (!hitsNode && !hitsPill) {
            var otherHits = 0;
            for (var si = 0; si < renderedSegments.length; si++) {
              var seg = renderedSegments[si];
              if (seg.segIndex === meta.segIndex) continue;
              if (segmentIntersectsRect(seg.x1, seg.y1, seg.x2, seg.y2, rect, 2)) {
                otherHits += 1;
              }
            }
            if (otherHits < bestOtherHits) {
              bestOtherHits = otherHits;
              fallbackCandidate = { x: cx, y: candY };
            }
            if (otherHits === 0) {
              chosenX = cx;
              chosenY = candY;
              foundClear = true;
              break;
            }
          }
        }
      }
      if (!foundClear && fallbackCandidate) {
        chosenX = fallbackCandidate.x;
        chosenY = fallbackCandidate.y;
      }

      placedPills.push({
        left: chosenX - pillW / 2,
        right: chosenX + pillW / 2,
        top: chosenY - pillH / 2,
        bottom: chosenY + pillH / 2
      });

      var textColor =
        meta.status === "error"
          ? "#d62828"
          : meta.status === "warn"
            ? "#9c5c00"
            : meta.status === "dns"
              ? "#1d4e89"
              : meta.status === "ok"
                ? "#147a56"
                : "#141414";

      var pillStroke =
        meta.status === "error"
          ? "#d62828"
          : meta.status === "warn"
            ? "#d98a00"
            : meta.status === "dns"
              ? "#1d4e89"
              : meta.status === "ok"
                ? "#147a56"
                : "rgba(20, 20, 20, 0.35)";

      var pillGroup = el("g");
      pillGroup.appendChild(
        el("rect", {
          x: (chosenX - pillW / 2).toFixed(1),
          y: (chosenY - pillH / 2).toFixed(1),
          width: pillW,
          height: pillH,
          rx: 3,
          fill: "#ffffff",
          stroke: pillStroke,
          "stroke-width": "1.25"
        })
      );
      if (hasStep) {
        var badgeCx = chosenX - pillW / 2 + 12;
        var badgeFill =
          meta.status === "ok"
            ? "#147a56"
            : meta.status === "warn"
              ? "#d98a00"
              : "#c82828";
        pillGroup.appendChild(
          el("circle", {
            cx: badgeCx.toFixed(1),
            cy: chosenY.toFixed(1),
            r: "8",
            fill: badgeFill
          })
        );
        pillGroup.appendChild(
          el(
            "text",
            {
              x: badgeCx.toFixed(1),
              y: (chosenY + 3.4).toFixed(1),
              "text-anchor": "middle",
              fill: "#ffffff",
              "font-size": "10",
              "font-family": "var(--font-mono, monospace)",
              "font-weight": "800"
            },
            String(meta.stepNum)
          )
        );
      }
      pillGroup.appendChild(
        el(
          "text",
          {
            x: (chosenX + (hasStep ? 9 : 0)).toFixed(1),
            y: (chosenY + 3.8).toFixed(1),
            "text-anchor": "middle",
            fill: textColor,
            "font-size": "11",
            "font-family": "var(--font-mono, monospace)",
            "font-weight": "700"
          },
          meta.label
        )
      );
      edgeLabelLayer.appendChild(pillGroup);
    });
    svgEl.appendChild(edgeLabelLayer);
    svgEl._lastNodeMap = nodeMap;
  }

  function updateInPlace(svgEl, patchMap) {
    if (!svgEl || !patchMap) return;
    Object.keys(patchMap).forEach(function (id) {
      var patch = patchMap[id];
      var subEl = svgEl.querySelector('[data-node-sub="' + id + '"]');
      var dotEl = svgEl.querySelector('[data-node-dot="' + id + '"]');
      var accentEl = svgEl.querySelector('[data-node-accent="' + id + '"]');
      var rectEl = svgEl.querySelector('[data-node-rect="' + id + '"]');
      var barEl = svgEl.querySelector('[data-node-bar="' + id + '"]');
      var labelEl = svgEl.querySelector('[data-node-label="' + id + '"]');
      var theme = patch.status ? nodeTheme(patch.status) : null;
      var groupEl = rectEl && rectEl.parentNode;

      if (labelEl && typeof patch.label === "string") {
        labelEl.textContent = trText(patch.label);
      }
      if (subEl && typeof patch.sub === "string") {
        subEl.textContent = trText(patch.sub);
      }
      if (theme) {
        if (groupEl && typeof groupEl.setAttribute === "function") {
          groupEl.setAttribute("opacity", patch.status === "idle" ? "0.62" : "1");
        }
        if (dotEl) dotEl.setAttribute("fill", theme.dot);
        if (accentEl) accentEl.setAttribute("fill", theme.accent);
        if (labelEl) labelEl.setAttribute("fill", theme.label);
        if (subEl) subEl.setAttribute("fill", theme.sub);
        if (rectEl) {
          rectEl.setAttribute("fill", theme.fill);
          rectEl.setAttribute("stroke", theme.stroke);
        }
      }
      if (barEl && typeof patch.bar === "number") {
        var maxW = parseFloat(barEl.getAttribute("data-bar-max") || "126");
        var pct = Math.max(0, Math.min(1, patch.bar));
        var bCol = theme ? theme.bar : "#147a56";
        barEl.setAttribute("width", (maxW * pct).toFixed(1));
        barEl.setAttribute("fill", bCol);
      }
    });
  }

  function isReducedMotion() {
    return (
      typeof global.matchMedia === "function" &&
      global.matchMedia("(prefers-reduced-motion: reduce)").matches
    );
  }

  function triggerNodeRipple(svgEl, nodeId, colorKey) {
    if (!svgEl || !nodeId || isReducedMotion()) return;
    var layer = typeof svgEl.querySelector === "function" ? svgEl.querySelector("#packet-layer") : null;
    var map = svgEl._lastNodeMap || {};
    var n = map[nodeId];
    if (!layer || !n) return;

    var color = STATUS_COLORS[colorKey] || STATUS_COLORS.accent;
    var ring = el("circle", {
      cx: n.x.toFixed(1),
      cy: n.y.toFixed(1),
      r: 20,
      fill: "none",
      stroke: color,
      "stroke-width": "2.2",
      opacity: "0.78"
    });
    layer.appendChild(ring);

    var start = null;
    var dur = 460;
    function step(ts) {
      if (layer.contains && !layer.contains(ring)) return;
      if (start === null) start = ts;
      var t = Math.min(1, (ts - start) / dur);
      var rad = 20 + t * Math.max(24, n.halfW * 0.65);
      ring.setAttribute("r", rad.toFixed(1));
      ring.setAttribute("opacity", (0.78 * (1 - t)).toFixed(2));
      if (t < 1 && typeof global.requestAnimationFrame === "function") {
        global.requestAnimationFrame(step);
      } else if (ring.parentNode) {
        ring.parentNode.removeChild(ring);
      }
    }
    if (typeof global.requestAnimationFrame === "function") {
      global.requestAnimationFrame(step);
    }
  }

  function stopAmbientFlow(svgEl) {
    if (!svgEl) return;
    if (svgEl._ambientRaf && typeof global.cancelAnimationFrame === "function") {
      global.cancelAnimationFrame(svgEl._ambientRaf);
    }
    svgEl._ambientRaf = null;
    svgEl._ambientStreams = null;
    if (Array.isArray(svgEl._ambientDots)) {
      svgEl._ambientDots.forEach(function (d) {
        if (d.el && d.el.parentNode) d.el.parentNode.removeChild(d.el);
      });
    }
    svgEl._ambientDots = [];
  }

  function setAmbientFlow(svgEl, streams) {
    stopAmbientFlow(svgEl);
    if (!svgEl || !Array.isArray(streams) || streams.length === 0 || isReducedMotion()) return;
    if (typeof global.requestAnimationFrame !== "function") return;
    var layer = typeof svgEl.querySelector === "function" ? svgEl.querySelector("#packet-layer") : null;
    var map = svgEl._lastNodeMap || {};
    if (!layer) return;

    var resolved = streams
      .map(function (st) {
        var pts = [];
        (st.path || []).forEach(function (nid) {
          if (map[nid]) pts.push({ x: map[nid].x, y: map[nid].y, id: nid });
        });
        return pts.length >= 2
          ? {
              pts: pts,
              color: STATUS_COLORS[st.color] || st.color || STATUS_COLORS.accent,
              colorKey: st.color || "accent",
              rateMs: Math.max(320, st.rateMs || 1100),
              speedMs: Math.max(180, st.speedMs || 340),
              radius: st.radius || 4,
              bounceAtEnd: Boolean(st.bounceAtEnd),
              lastSpawn: -99999
            }
          : null;
      })
      .filter(Boolean);

    if (resolved.length === 0) return;

    var dots = [];
    svgEl._ambientStreams = resolved;
    svgEl._ambientDots = dots;

    function tick(ts) {
      if (svgEl._ambientStreams !== resolved) return;
      if (typeof document !== "undefined" && document.hidden) {
        svgEl._ambientRaf = global.requestAnimationFrame(tick);
        return;
      }

      // Spawn new packets per stream cadence (capped to avoid clutter)
      if (dots.length < 18) {
        resolved.forEach(function (s, idx) {
          var stagger = idx * 140;
          if (ts - s.lastSpawn >= s.rateMs && ts >= stagger) {
            s.lastSpawn = ts;
            var circle = el("circle", {
              cx: s.pts[0].x.toFixed(1),
              cy: s.pts[0].y.toFixed(1),
              r: s.radius,
              fill: s.color,
              opacity: "0.9"
            });
            layer.appendChild(circle);
            dots.push({
              el: circle,
              stream: s,
              segIdx: 0,
              segStart: ts
            });
          }
        });
      }

      for (var i = dots.length - 1; i >= 0; i--) {
        var d = dots[i];
        if (layer.contains && !layer.contains(d.el)) {
          dots.splice(i, 1);
          continue;
        }
        var pts = d.stream.pts;
        var t = Math.min(1, (ts - d.segStart) / d.stream.speedMs);
        var a = pts[d.segIdx];
        var b = pts[d.segIdx + 1];
        d.el.setAttribute("cx", (a.x + (b.x - a.x) * t).toFixed(1));
        d.el.setAttribute("cy", (a.y + (b.y - a.y) * t).toFixed(1));

        if (t >= 1) {
          d.segIdx += 1;
          if (d.segIdx < pts.length - 1) {
            d.segStart = ts;
          } else {
            if (d.stream.bounceAtEnd) {
              triggerNodeRipple(svgEl, pts[pts.length - 1].id, d.stream.colorKey);
            }
            if (d.el.parentNode) d.el.parentNode.removeChild(d.el);
            dots.splice(i, 1);
          }
        }
      }

      svgEl._ambientRaf = global.requestAnimationFrame(tick);
    }

    svgEl._ambientRaf = global.requestAnimationFrame(tick);
  }

  function animatePacket(svgEl, model, nodePath, colorKey, captionEl, captionText) {
    if (captionEl && typeof captionText === "string") {
      captionEl.textContent = trText(captionText);
    }
    if (!svgEl || !Array.isArray(nodePath) || nodePath.length < 2) return;
    if (isReducedMotion()) {
      return;
    }

    var layer = svgEl.querySelector("#packet-layer");
    var map = svgEl._lastNodeMap || buildNodeMap((model && model.nodes) || []);
    if (!layer) return;

    var points = [];
    for (var i = 0; i < nodePath.length; i++) {
      var n = map[nodePath[i]];
      if (n) points.push({ x: n.x, y: n.y });
    }
    if (points.length < 2) return;

    var dot = el("circle", {
      cx: points[0].x,
      cy: points[0].y,
      r: 5.5,
      fill: STATUS_COLORS[colorKey] || STATUS_COLORS.accent,
      opacity: "0.95"
    });
    layer.appendChild(dot);

    var segIdx = 0;
    var segStart = null;
    var segDuration = 280;

    function step(ts) {
      if (layer.contains && !layer.contains(dot)) return;
      if (segStart === null) segStart = ts;
      var elapsed = ts - segStart;
      var t = Math.min(1, elapsed / segDuration);
      var a = points[segIdx];
      var b = points[segIdx + 1];
      dot.setAttribute("cx", (a.x + (b.x - a.x) * t).toFixed(1));
      dot.setAttribute("cy", (a.y + (b.y - a.y) * t).toFixed(1));

      if (t < 1) {
        global.requestAnimationFrame(step);
      } else {
        segIdx += 1;
        if (segIdx < points.length - 1) {
          segStart = ts;
          global.requestAnimationFrame(step);
        } else {
          if (dot.parentNode) dot.parentNode.removeChild(dot);
        }
      }
    }

    global.requestAnimationFrame(step);
  }

  function findLayerById(svgEl, layerId) {
    if (!svgEl || !svgEl.children) return null;
    for (var i = 0; i < svgEl.children.length; i += 1) {
      var child = svgEl.children[i];
      if (child && child.getAttribute && child.getAttribute("id") === layerId) {
        return child;
      }
    }
    return null;
  }

  function setXrayAttr(el, val) {
    if (!el) return;
    if (el.classList) {
      el.classList.toggle("is-xray-active", val === "active");
      el.classList.toggle("is-xray-dim", val === "dim");
    }
    if (val) {
      if (el.setAttribute) el.setAttribute("data-xray-state", val);
    } else if (el.removeAttribute) {
      el.removeAttribute("data-xray-state");
    } else if (el.setAttribute) {
      el.setAttribute("data-xray-state", "");
    }
  }

  function clearHighlight(svgEl) {
    if (!svgEl) return;
    var nodeLayer = findLayerById(svgEl, "node-layer");
    var edgeLayer = findLayerById(svgEl, "edge-layer");
    var i;
    if (nodeLayer && nodeLayer.children) {
      for (i = 0; i < nodeLayer.children.length; i += 1) {
        setXrayAttr(nodeLayer.children[i], "");
      }
    }
    if (edgeLayer && edgeLayer.children) {
      for (i = 0; i < edgeLayer.children.length; i += 1) {
        setXrayAttr(edgeLayer.children[i], "");
      }
    }
  }

  function highlightHop(svgEl, fromId, toId) {
    if (!svgEl) return;
    if (!fromId && !toId) {
      clearHighlight(svgEl);
      return;
    }
    var nodeLayer = findLayerById(svgEl, "node-layer");
    var edgeLayer = findLayerById(svgEl, "edge-layer");
    var i;
    if (nodeLayer && nodeLayer.children) {
      for (i = 0; i < nodeLayer.children.length; i += 1) {
        var n = nodeLayer.children[i];
        var nid = n && n.getAttribute ? n.getAttribute("data-node-id") : "";
        if (!nid) continue;
        var isNodeActive = nid === fromId || nid === toId;
        setXrayAttr(n, isNodeActive ? "active" : "dim");
      }
    }
    if (edgeLayer && edgeLayer.children) {
      for (i = 0; i < edgeLayer.children.length; i += 1) {
        var e = edgeLayer.children[i];
        var ef = e && e.getAttribute ? e.getAttribute("data-edge-from") : "";
        var et = e && e.getAttribute ? e.getAttribute("data-edge-to") : "";
        if (!ef && !et) continue;
        var isEdgeActive = (ef === fromId && et === toId) || (ef === toId && et === fromId);
        setXrayAttr(e, isEdgeActive ? "active" : "dim");
      }
    }
  }

  global.TopologyRenderer = {
    render: render,
    updateInPlace: updateInPlace,
    animatePacket: animatePacket,
    setAmbientFlow: setAmbientFlow,
    stopAmbientFlow: stopAmbientFlow,
    triggerNodeRipple: triggerNodeRipple,
    highlightHop: highlightHop,
    clearHighlight: clearHighlight,
    STATUS_COLORS: STATUS_COLORS
  };
})(window);
