/* Water Tracker standalone runtime.
   Renders the app's template (<template id="wt-tpl">) with Preact, so the same component code that ran
   in the design canvas runs as a normal web page:
   - {{path}} holes in text and attributes, read from renderVals() and loop variables
   - <sc-if value="{{x}}"> and <sc-for list="{{xs}}" as="item">
   - onClick / onChange / onKeyDown ... handlers given as {{fn}} holes */
(function () {
  'use strict';
  var h = preact.h, Fragment = preact.Fragment;
  var FULL = /^\{\{\s*([^}]+?)\s*\}\}$/;
  var HOLE = /\{\{\s*([^}]+?)\s*\}\}/g;
  var BOOL = { muted: 1, autoplay: 1, loop: 1, playsinline: 1, checked: 1, disabled: 1, hidden: 1, required: 1, readonly: 1, selected: 1, open: 1, multiple: 1 };

  function lookup(path, sc) {
    if (path === 'true') return true;
    if (path === 'false') return false;
    if (/^-?\d+(\.\d+)?$/.test(path)) return +path;
    var parts = path.split('.');
    var v = Object.prototype.hasOwnProperty.call(sc.loc, parts[0]) ? sc.loc[parts[0]] : sc.vals[parts[0]];
    for (var i = 1; i < parts.length; i++) { if (v == null) return undefined; v = v[parts[i]]; }
    return v;
  }
  function str(v) { return v == null || v === false ? '' : String(v); }
  function interp(text) {
    if (!/\{\{/.test(text)) return function () { return text; };
    var m = FULL.exec(text);
    if (m) { var p = m[1]; return function (sc) { return lookup(p, sc); }; }
    return function (sc) { return text.replace(HOLE, function (_, p) { return str(lookup(p, sc)); }); };
  }

  function compileChildren(node) {
    var out = [];
    node.childNodes.forEach(function (c) { var f = compile(c); if (f) out.push(f); });
    return function (sc) {
      var r = [];
      // Keep a null placeholder for a hidden <sc-if> so every sibling keeps its position between renders.
      // (Dropping it shifts the siblings, and Preact then moves the wrong DOM nodes when tabs switch.)
      for (var i = 0; i < out.length; i++) { var v = out[i](sc); r.push(v == null ? null : v); }
      return r;
    };
  }

  function compile(node) {
    if (node.nodeType === 3) {
      var t = interp(node.nodeValue);
      return function (sc) { return str(t(sc)); };
    }
    if (node.nodeType !== 1) return null;
    var tag = node.localName;
    if (tag === 'helmet') return null;
    if (tag === 'sc-if') {
      var cond = interp(node.getAttribute('value') || '');
      var kidsIf = compileChildren(node);
      return function (sc) { return cond(sc) ? h(Fragment, null, kidsIf(sc)) : null; };
    }
    if (tag === 'sc-for') {
      var list = interp(node.getAttribute('list') || '');
      var as = node.getAttribute('as') || 'item';
      var kidsFor = compileChildren(node);
      return function (sc) {
        var arr = list(sc) || [];
        return h(Fragment, null, arr.map(function (item, i) {
          var loc = Object.assign({}, sc.loc); loc[as] = item;
          return h(Fragment, { key: i }, kidsFor({ vals: sc.vals, loc: loc }));
        }));
      };
    }
    var type = (node.getAttribute('type') || '').toLowerCase();
    var textLike = (tag === 'input' && type !== 'checkbox' && type !== 'radio' && type !== 'file') || tag === 'textarea';
    var attrs = [];
    var srcAttr = null;
    Array.prototype.forEach.call(node.attributes, function (a) {
      var name = a.name;
      if (name.indexOf('hint-') === 0 || name === 'data-dc-script') return;
      var lname = name.toLowerCase();
      if (lname.indexOf('on') === 0) {
        name = (lname === 'onchange' && textLike) ? 'oninput' : lname;
      }
      var getter = interp(a.value);
      var isBool = BOOL[lname] && a.value === '';
      var entry = { name: name, get: getter, bool: isBool };
      if (tag === 'video' && lname === 'src') srcAttr = entry; else attrs.push(entry);
    });
    if (srcAttr) attrs.push(srcAttr); // set muted/playsinline before the source, for iPhone autoplay
    var kids = compileChildren(node);
    return function (sc) {
      var props = {};
      for (var i = 0; i < attrs.length; i++) {
        var at = attrs[i];
        var v = at.bool ? true : at.get(sc);
        if (v === undefined || v === null) continue;
        props[at.name] = v;
      }
      return h(tag, props, kids(sc));
    };
  }

  var tplFn = null;
  function template() {
    if (tplFn) return tplFn;
    var tpl = document.getElementById('wt-tpl');
    tplFn = compileChildren(tpl.content);
    return tplFn;
  }

  window.DCLogic = class DCLogic extends preact.Component {
    render() {
      var vals = this.renderVals();
      return h(Fragment, null, template()({ vals: vals, loc: {} }));
    }
  };
})();
