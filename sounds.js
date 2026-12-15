/* The Taylor Christmas Quiz: sound effects, all made in the browser (no audio files).
   Each function takes an AudioContext, a node to play into and a start time,
   so the same code plays live and can be rendered offline for checking.
   The sounds are modelled on the real objects: split-flap boards, a ticket
   clipper, a rubber stamp, and struck metal bars in a station hall. */
window.YIQSound = (function () {
  "use strict";

  var perCtx = [];
  function kit(c) {
    for (var i = 0; i < perCtx.length; i++) if (perCtx[i].c === c) return perCtx[i];
    var k = { c: c };
    // white noise to excite things with
    k.noise = c.createBuffer(1, Math.floor(c.sampleRate * 0.5), c.sampleRate);
    var d = k.noise.getChannelData(0);
    for (var j = 0; j < d.length; j++) d[j] = Math.random() * 2 - 1;
    // a computed hall: decaying, darkening noise as the reverb impulse
    var len = Math.floor(c.sampleRate * 2.4), ir = c.createBuffer(2, len, c.sampleRate);
    for (var ch = 0; ch < 2; ch++) {
      var x = ir.getChannelData(ch), lp = 0;
      for (var n = 0; n < len; n++) {
        var tt = n / c.sampleRate, a = 0.25 + 0.7 * Math.min(1, tt / 0.6);   // highs die faster
        lp += a * ((Math.random() * 2 - 1) - lp);
        x[n] = lp * Math.exp(-tt * 2.6) * (tt < 0.012 ? tt / 0.012 : 1);
      }
    }
    k.ir = ir;
    perCtx.push(k);
    return k;
  }
  // a reverb send feeding `out`, made once per output node
  function hall(c, out) {
    var k = kit(c);
    k.halls = k.halls || [];
    for (var i = 0; i < k.halls.length; i++) if (k.halls[i].out === out) return k.halls[i].node;
    var conv = c.createConvolver(), g = c.createGain();
    conv.buffer = k.ir; g.gain.value = 0.5;
    conv.connect(g); g.connect(out);
    k.halls.push({ out: out, node: conv });
    return conv;
  }

  function burst(c, out, t, len, freq, q, vol, type) {
    var src = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    src.buffer = kit(c).noise;
    f.type = type || "bandpass"; f.frequency.value = freq; f.Q.value = q;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.0008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    src.connect(f); f.connect(g); g.connect(out);
    src.start(t, Math.random() * 0.4); src.stop(t + len + 0.02);
  }
  // one decaying sine: a mode of something that rings
  function mode(c, out, t, freq, vol, decay, drop) {
    var o = c.createOscillator(), g = c.createGain();
    o.type = "sine";
    o.frequency.setValueAtTime(freq, t);
    if (drop) o.frequency.exponentialRampToValueAtTime(freq * drop, t + decay);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.002);
    g.gain.exponentialRampToValueAtTime(0.0001, t + decay);
    o.connect(g); g.connect(out);
    o.start(t); o.stop(t + decay + 0.02);
  }
  // a struck metal bar (glockenspiel / vibraphone): inharmonic partials, highs die first
  function bar(c, out, t, freq, vol, dur, partials) {
    (partials || [[1, 1, 1], [2.76, 0.32, 0.42], [5.40, 0.1, 0.22], [8.93, 0.04, 0.12]]).forEach(function (p) {
      var o = c.createOscillator(), g = c.createGain();
      o.type = "sine"; o.frequency.value = freq * p[0];
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(vol * p[1], t + 0.004);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur * p[2]);
      o.connect(g); g.connect(out);
      o.start(t); o.stop(t + dur * p[2] + 0.05);
    });
    // the mallet's soft contact
    burst(c, out, t, 0.012, freq * 3, 1, vol * 0.25);
  }
  function wet(c, out) {
    var bus = c.createGain();
    bus.connect(out); bus.connect(hall(c, out));
    return bus;
  }

  // one plastic flap falling: a tick, the flap's own ring, a soft knock on the stop
  function flap(c, out, t, v) {
    burst(c, out, t, 0.004, 4200 + Math.random() * 2500, 0.9, v);
    burst(c, out, t + 0.0005, 0.022, 1500 + Math.random() * 1300, 9, v * 2.2);
    burst(c, out, t + 0.001, 0.016, 650, 1.2, v * 0.5, "lowpass");
  }

  return {
    // a split-flap board: irregular flaps for `ms`, thick at first, thinning at the end
    clatter: function (c, out, t, ms) {
      var dur = Math.max(0.15, ms / 1000), n = Math.round(dur * 70);
      for (var i = 0; i < n; i++) {
        var u = Math.pow(Math.random(), 1.35);           // more flaps early on
        flap(c, out, t + u * dur, 0.22 + Math.random() * 0.3);
      }
    },
    // a steel ticket clipper: click as the jaws bite through card, clack as the spring opens
    punch: function (c, out, t) {
      burst(c, out, t, 0.005, 5200, 0.8, 0.8);                       // jaws meeting
      mode(c, out, t, 6100, 0.06, 0.02);                              // a little steel ring
      burst(c, out, t + 0.003, 0.016, 2400, 1.2, 0.5);               // card giving way
      burst(c, out, t + 0.085, 0.004, 4300, 0.8, 0.45);              // spring opening
    },
    // a rubber stamp thumped onto paper on a wooden desk
    thud: function (c, out, t) {
      burst(c, out, t, 0.06, 260, 0.7, 0.55, "lowpass");             // the desk taking the weight
      mode(c, out, t, 235, 0.22, 0.03);                              // wood
      mode(c, out, t, 590, 0.12, 0.022);
      burst(c, out, t, 0.04, 1500, 0.8, 0.6);                        // paper slap
      burst(c, out, t, 0.006, 4800, 0.7, 0.2);
    },
    // a station announcement chime: three soft bars in a hall
    announce: function (c, out, t) {
      var bus = wet(c, out);
      [659.25, 523.25, 392].forEach(function (f, i) {
        bar(c, bus, t + i * 0.42, f, 0.17, 2.2, [[1, 1, 1], [4.0, 0.18, 0.35], [10.0, 0.04, 0.12]]);
      });
    },
    // the big finish: a glockenspiel phrase that settles on a ringing chord
    chime: function (c, out, t) {
      var bus = wet(c, out);
      var phrase = [392, 523.25, 659.25, 783.99, 1046.5, 1318.51, 1046.5, 1567.98];
      phrase.forEach(function (f, i) { bar(c, bus, t + i * 0.16, f, 0.14 - i * 0.006, 2.6); });
      var end = t + phrase.length * 0.16 + 0.12;
      [523.25, 659.25, 783.99, 1046.5].forEach(function (f, i) { bar(c, bus, end + i * 0.025, f, 0.09, 4.5); });
    }
  };
})();
