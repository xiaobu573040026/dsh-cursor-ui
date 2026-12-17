// 35-scenes -- 一键情景模式：护眼 / 专注 / 演示，一次应用一组设置组合
// 情景只改已存在的设置键（经 update 的 merge 白名单过滤），不新增 DEFAULTS 键。

const SCENES = {
  eye: { label: '👀 护眼', patch: { accent: 'amber', font: 'serif', shadow: 'normal', fx: 'normal', body: 'lg', leading: 'loose', codeShine: 'off' } },
  focus: { label: '🎯 专注', patch: { hideClock: 'on', hideStatus: 'on', density: 'compact', lane: 'narrow', fx: 'normal', motion: 'off', auroraBg: 'off' } },
  demo: { label: '📺 演示', patch: { body: 'lg', shadow: 'strong', fx: 'rich', motion: 'on', headingWeight: 'bold', bubbleGlow: 'on' } },
};

function SettingsScenes({ value, update }) {
  const [msg, setMsg] = useState('');
  const apply = key => {
    const scene = SCENES[key];
    if (!scene) return;
    // 只提交 DEFAULTS 中存在的键，避免脏键进 state
    const patch = {};
    for (const k of Object.keys(scene.patch)) { if (k in DEFAULTS) patch[k] = scene.patch[k]; }
    update(patch);
    setMsg('✓ 已应用「' + scene.label + '」');
    setTimeout(() => setMsg(''), 1800);
  };
  return h('div', null,
    h('div', { className: 'dcui-group-title' }, '情景模式'),
    h('div', { className: 'dcui-row' },
      Object.keys(SCENES).map(key => h('button', {
        key: key, type: 'button', className: 'dcui-chip',
        'data-label': SCENES[key].label, onClick: () => apply(key)
      }, SCENES[key].label))),
    msg ? h('p', { className: 'dcui-hint' }, msg) : null
  );
}
