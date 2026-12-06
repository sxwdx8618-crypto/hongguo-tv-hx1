const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

const source = fs.readFileSync(require.resolve('../core/cmd/hongguotv/ui/app.js'), 'utf8');
const implementation = source.slice(source.indexOf('  function cancelQualitySwitch('), source.indexOf('  function sendDanmaku('));

function fixture() {
  let prepare;
  let fail;
  let pauses = 0;
  let resumes = 0;
  const message = { textContent: '' };
  const video = { src: '/video/720', currentTime: 10, paused: false, ended: false, pause() { pauses++; }, load() {} };
  const playback = { item: { series_id: 'show' }, vid: 'episode', position: 10, started: true };
  const context = vm.createContext({
    AbortController, URLSearchParams,
    qualityPrevious: null, qualityRequest: null, qualityEpoch: 0, playerOptionsOpen: true,
    feedGeneration: 1, activePlayback: playback, playbackQuality: '720P', playbackPreferences: { quality: '720P' },
    playbackRequest: {}, applicationInBackground: false,
    document: { getElementById: id => id === 'hero-video' ? video : message },
    episodePrefetch: { cancel() {} }, rangePlaybackEnabled: () => false,
    applicationHidden: () => false, captureLastPlaybackFrame() {},
    fetchData: () => new Promise((resolve, reject) => { prepare = resolve; fail = reject; }),
    playMedia: () => { resumes++; return Promise.resolve(); },
    bindPlaybackPresentation() {}, stageNativePlaybackStartPosition() {}, clearRangeStallTimer() {},
    episodeLoadingText: () => '', setPlayerStatus() {}, savePlaybackPreferences() {}, updatePlaybackControls() {},
    closePlayerOptions() {}, uiText: (_key, text) => text, localizedError: error => error.message,
  });
  vm.runInContext(implementation, context);
  context.switchQuality('1080P');
  return { context, playback, video, message, prepare, fail, counts: () => [pauses, resumes] };
}

test('quality preparation leaves the old stream playing and uses the current timestamp at handoff', async () => {
  const { video, playback, prepare, counts } = fixture();
  assert.equal(video.src, '/video/720');
  assert.deepEqual(counts(), [0, 0]);
  video.currentTime = 15;
  prepare({ path: '/video/1080', quality: '1080P' });
  await new Promise(setImmediate);
  assert.equal(video.src, '/video/1080');
  assert.equal(playback.position, 15);
  assert.deepEqual(counts(), [0, 1]);
});

test('failed or cancelled quality preparation leaves the old source and playback state intact', async () => {
  const failed = fixture();
  failed.fail(new Error('服务超时'));
  await new Promise(setImmediate);
  assert.match(failed.message.textContent, /原视频保留/);
  assert.equal(failed.video.src, '/video/720');
  assert.deepEqual(failed.counts(), [0, 0]);

  const cancelled = fixture();
  cancelled.context.cancelQualitySwitch();
  cancelled.prepare({ path: '/video/1080', quality: '1080P' });
  await new Promise(setImmediate);
  assert.equal(cancelled.video.src, '/video/720');
  assert.deepEqual(cancelled.counts(), [0, 0]);
});
