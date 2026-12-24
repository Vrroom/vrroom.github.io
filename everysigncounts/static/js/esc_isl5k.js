(function () {
  var PAGE_WIDE = 8;
  var PAGE_NARROW = 4;
  var FIRST_GLOSS = 'home';
  var MAX_SUGGESTIONS = 20;
  var DATA_DIR = 'static/data/';

  var root = document.getElementById('isl5k');
  var input = document.getElementById('isl5k_gloss');
  var options = document.getElementById('isl5k_options');
  var grid = document.getElementById('isl5k_grid');
  var message = document.getElementById('isl5k_message');
  var messageText = document.getElementById('isl5k_message_text');
  var backBtn = document.getElementById('isl5k_back');
  var relatedOver = document.getElementById('isl5k_related_over');
  var relatedSide = document.getElementById('isl5k_related_side');
  var dictBox = document.getElementById('isl5k_dict_box');

  var glosses = [];
  var signFiles = {};
  var clips = [];
  var shown = 0;

  function findGloss(text) {
    var want = text.trim().toLowerCase();
    if (want === '') return null;
    var tests = [
      function (g) { return g === want; },
      function (g) { return g.indexOf(want) === 0; },
      function (g) { return g.indexOf(want) >= 0; },
    ];
    for (var i = 0; i < tests.length; i++) {
      for (var j = 0; j < glosses.length; j++) {
        if (tests[i](glosses[j][0].toLowerCase())) return glosses[j][1];
      }
    }
    return null;
  }

  function suggest() {
    var want = input.value.trim().toLowerCase();
    options.textContent = '';
    if (want === '') return;
    var seen = {};
    for (var i = 0; i < glosses.length && options.children.length < MAX_SUGGESTIONS; i++) {
      var gloss = glosses[i][0];
      if (gloss.toLowerCase().indexOf(want) !== 0 || seen[gloss]) continue;
      seen[gloss] = true;
      var option = escEl('option');
      option.value = gloss;
      options.appendChild(option);
    }
  }

  function loadSign(hashPrefix) {
    var name = hashPrefix.slice(0, 2);
    if (!signFiles[name]) signFiles[name] = escFetchJson(DATA_DIR + 'signs/' + name + '.json');
    return signFiles[name].then(function (file) {
      var hash = Object.keys(file).filter(function (key) { return key.indexOf(hashPrefix) === 0; })[0];
      if (!hash) throw new Error('(loadSign): no sign with hash prefix ' + hashPrefix);
      return {hash: hash, record: file[hash]};
    });
  }

  function showOverlay(panel) {
    message.hidden = panel !== message;
    relatedOver.hidden = panel !== relatedOver;
    grid.style.visibility = panel ? 'hidden' : 'visible';
  }

  function showMessage(text, withBack) {
    messageText.textContent = text;
    backBtn.hidden = !withBack;
    showOverlay(message);
  }

  function pageSize() {
    return root.clientWidth <= ESC_NARROW_PX ? PAGE_NARROW : PAGE_WIDE;
  }

  function showPage() {
    var size = pageSize();
    var page = clips.slice(shown, shown + size);
    shown += page.length;
    grid.textContent = '';
    for (var i = 0; i < size; i++) {
      var box = escEl('div', 'esc-box esc-square');
      grid.appendChild(box);
      if (i >= page.length) continue;
      var video = escEl('video');
      video.muted = true;
      video.loop = true;
      video.playsInline = true;
      video.preload = 'metadata';
      box.appendChild(video);
      escPlayOnClick(box);
      escLoadClip(box, escClipUrl('videos/isl_5k/' + page[i]));
    }
    showOverlay(null);
  }

  function showWaiting() {
    grid.textContent = '';
    for (var i = 0; i < pageSize(); i++) {
      escShowRing(grid.appendChild(escEl('div', 'esc-box esc-square')));
    }
    escShowRing(dictBox, 'small');
  }

  function showRelated(target, related) {
    target.textContent = '';
    target.appendChild(escEl('div', 'esc-side-title', 'Related glosses'));
    related.forEach(function (pair) {
      var link = escEl('a', '', pair[1]);
      link.onclick = function () {
        input.value = pair[1];
        showSign(pair[0]);
      };
      target.appendChild(link);
    });
  }

  function showSign(hashPrefix) {
    loadSign(hashPrefix).then(function (sign) {
      var record = sign.record;
      var names = document.getElementById('isl5k_names');
      names.textContent = record.glosses.join(', ');
      names.title = names.textContent;
      document.getElementById('isl5k_meaning').textContent = record.meaning || '';
      escClearBox(dictBox);
      dictBox.querySelector('video').hidden = !record.dictionary;
      if (record.dictionary) escLoadClip(dictBox, escClipUrl('videos/dictionary/' + sign.hash + '.mp4'), 'small');
      showRelated(relatedSide, record.related);
      showRelated(relatedOver, record.related);
      clips = escShuffled(record.clips);
      shown = 0;
      showPage();
    });
  }

  function search() {
    var hashPrefix = findGloss(input.value);
    if (hashPrefix) showSign(hashPrefix);
    else showMessage('No gloss matches "' + input.value.trim() + '".', false);
  }

  document.getElementById('isl5k_form').onsubmit = function (event) {
    event.preventDefault();
    search();
  };
  input.oninput = suggest;
  document.getElementById('isl5k_reshuffle').onclick = function () {
    if (shown >= clips.length) showMessage('Sorry, no more clips.', true);
    else showPage();
  };
  backBtn.onclick = function () {
    shown = 0;
    showPage();
  };
  document.getElementById('isl5k_menu').onclick = function () {
    showOverlay(relatedOver.hidden ? relatedOver : null);
  };
  escPlayOnClick(dictBox);
  showWaiting();

  escWhenVisible(root, function () {
    escFetchJson(DATA_DIR + 'glosses.json').then(function (rows) {
      glosses = rows;
      input.value = FIRST_GLOSS;
      search();
    });
  });
})();
