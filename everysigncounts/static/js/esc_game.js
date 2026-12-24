(function () {
  var CLIPS_PER_GAME = 5;
  var CLOSE_SEC = 0.5;
  var LOOP_PAD_SEC = 0.3;
  var VERDICT_MS = 900;
  var FADE_MS = 300;
  var CLIPS_DIR = 'static/videos/game/';
  var GRADES = {
    spotted: {icon: 'static/images/tick.svg', word: 'Spotted!'},
    close: {icon: 'static/images/close.svg', word: 'Close!'},
    missed: {icon: 'static/images/cross.svg', word: 'Missed!'},
  };

  var stage = document.getElementById('game_stage');
  var dict = document.getElementById('game_dict');
  var news = document.getElementById('game_news');
  var dictBox = document.getElementById('game_dict_box');
  var newsBox = document.getElementById('game_news_box');
  var bar = document.getElementById('game_bar');
  var span = bar.querySelector('.esc-bar-span');
  var markLine = bar.querySelector('.esc-bar-mark');
  var playBtn = document.getElementById('game_play');
  var markBtn = document.getElementById('game_mark');
  var verdict = document.getElementById('game_verdict');
  var band = document.getElementById('game_band');
  var where = document.getElementById('game_where');
  var endPanel = document.getElementById('game_end');

  var pool = [];
  var order = [];
  var at = 0;
  var counts = {spotted: 0, close: 0, missed: 0};
  var clip = null;
  var phase = 'loading';

  function startGame() {
    order = escShuffled(pool).slice(0, CLIPS_PER_GAME);
    at = 0;
    counts = {spotted: 0, close: 0, missed: 0};
    endPanel.hidden = true;
    showClip();
  }

  function showClip() {
    clip = order[at];
    phase = 'loading';
    playBtn.disabled = true;
    markBtn.disabled = true;
    markBtn.textContent = 'Mark sign';
    verdict.hidden = true;
    band.hidden = true;
    span.hidden = true;
    markLine.hidden = true;
    escSetBar(bar, 0);
    document.getElementById('game_gloss').textContent = clip.gloss;
    document.getElementById('game_count').textContent = 'Clip ' + (at + 1) + ' of ' + order.length;
    escShowCaption(document.getElementById('game_caption'), clip.caption, clip.word);

    var ready = 0;
    function oneReady() {
      ready += 1;
      if (ready < 2) return;
      phase = 'playing';
      dict.playbackRate = ESC_PLAY_RATE;
      news.playbackRate = ESC_PLAY_RATE;
      playBtn.disabled = false;
      markBtn.disabled = false;
    }
    dict.addEventListener('loadeddata', oneReady, {once: true});
    news.addEventListener('loadeddata', oneReady, {once: true});
    escLoadClip(dictBox, CLIPS_DIR + clip.id + '_dict.mp4', 'big');
    escLoadClip(newsBox, CLIPS_DIR + clip.id + '_news.mp4', 'big');
  }

  function togglePlay() {
    escTogglePlay(news);
  }

  function gradeOf(t) {
    if (t >= clip.sign_start && t <= clip.sign_end) return 'spotted';
    if (t >= clip.sign_start - CLOSE_SEC && t <= clip.sign_end + CLOSE_SEC) return 'close';
    return 'missed';
  }

  function mark() {
    var t = news.currentTime;
    var grade = gradeOf(t);
    counts[grade] += 1;
    news.pause();
    phase = 'verdict';
    playBtn.disabled = true;
    markBtn.disabled = true;
    markLine.style.left = (100 * t / news.duration) + '%';
    markLine.hidden = false;
    verdict.src = GRADES[grade].icon;
    verdict.alt = GRADES[grade].word;
    document.getElementById('game_grade').textContent = GRADES[grade].word;
    verdict.className = 'esc-verdict big';
    verdict.hidden = false;
    where.hidden = true;
    band.classList.add('big');
    band.hidden = false;
    setTimeout(showAnswer, VERDICT_MS);
  }

  function showAnswer() {
    phase = 'answer';
    verdict.className = 'esc-verdict small';
    where.hidden = false;
    band.classList.remove('big');
    span.style.left = (100 * clip.sign_start / news.duration) + '%';
    span.style.width = (100 * (clip.sign_end - clip.sign_start) / news.duration) + '%';
    span.hidden = false;
    markBtn.textContent = at + 1 < order.length ? 'Next clip' : 'Finish';
    playBtn.disabled = false;
    markBtn.disabled = false;
    news.currentTime = Math.max(0, clip.sign_start - LOOP_PAD_SEC);
    escPlay(news);
  }

  function nextClip() {
    news.pause();
    dict.pause();
    stage.classList.add('fading');
    setTimeout(function () {
      at += 1;
      if (at < order.length) showClip();
      else showEnd();
      stage.classList.remove('fading');
    }, FADE_MS);
  }

  function showEnd() {
    phase = 'end';
    var score = counts.spotted + 0.5 * counts.close;
    document.getElementById('game_score').textContent = 'You scored ' + score + '/' + order.length;
    document.getElementById('game_figure').src = 'static/images/thank_you.webp';
    endPanel.hidden = false;
  }

  function draw() {
    if (phase === 'answer' && news.currentTime >= clip.sign_end + LOOP_PAD_SEC) {
      news.currentTime = Math.max(0, clip.sign_start - LOOP_PAD_SEC);
    }
    escSetBar(bar, news.currentTime / news.duration);
  }

  playBtn.onclick = togglePlay;
  escPlayOnClick(newsBox);
  newsBox.onclick = function () {
    if (phase === 'playing' || phase === 'answer') togglePlay();
  };
  markBtn.onclick = function () {
    if (phase === 'playing') mark();
    else if (phase === 'answer') nextClip();
  };
  bar.onclick = function (event) {
    if (phase !== 'playing' && phase !== 'answer') return;
    news.currentTime = escBarFraction(bar, event) * news.duration;
  };
  document.getElementById('game_again').onclick = startGame;
  news.addEventListener('play', function () { playBtn.textContent = 'Pause'; });
  news.addEventListener('pause', function () { playBtn.textContent = 'Play'; });
  news.addEventListener('ended', function () {
    if (phase !== 'answer') return;
    news.currentTime = Math.max(0, clip.sign_start - LOOP_PAD_SEC);
    escPlay(news);
  });
  escFollow(news, draw);
  escPlayOnClick(dictBox);
  escShowRing(dictBox, 'big');
  escShowRing(newsBox, 'big');

  escWhenVisible(stage, function () {
    escFetchJson('static/data/game.json').then(function (clips) {
      pool = clips;
      startGame();
    });
  });
})();
