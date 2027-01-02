import { escapeHTML } from '../orders/view.js';
import { allowsMotion } from '../studio/feedback.js';

export function assessmentHTML(score, coins = 0, xp = 0, comment = score.comment) {
  return `<section class="cake-assessment" aria-label="成品百分制評分"><p class="eyebrow">CAKE APPRAISAL · v${score.version}</p><div class="assessment-head"><strong class="assessment-total" data-final-score="${score.total}">${score.total}</strong><div><b>/ 100 · ${score.grade}</b><p class="assessment-stars" aria-hidden="true">${'★'.repeat(Math.max(1,Math.ceil(score.total/20)))}</p></div></div><dl class="assessment-details">${score.details.map(d=>`<div><dt>${escapeHTML(d.label)} <b>${d.score} / 20</b></dt><dd><meter min="0" max="20" value="${d.score}" aria-label="${escapeHTML(d.label)}"></meter><small>${escapeHTML(d.note)}</small></dd></div>`).join('')}</dl><p class="assessment-comment">「${escapeHTML(comment)}」</p><p class="assessment-reward">本次獎勵：${coins} 金幣 · ${xp} EXP</p><small>評分本身不額外發獎；以上為本次完成／交付／參賽的獎勵。</small></section>`;
}

/** Short UI-only count-up; cancel on dialog close, obey reduced motion. */
export function animateAssessment(root) {
  if(!allowsMotion())return;
  const el=root.querySelector('[data-final-score]');
  if(!el)return;
  const total=Number(el.dataset.finalScore),start=performance.now();
  el.textContent=0;
  let frame;
  const dialog=root.closest('dialog');
  const stop=()=>{cancelAnimationFrame(frame);el.textContent=total;};
  const tick=now=>{
    if(!el.isConnected || (dialog&&!dialog.open)){stop();return;}
    const progress=Math.min(1,(now-start)/550);
    el.textContent=Math.round(total*(1-(1-progress)**3));
    if(progress<1)frame=requestAnimationFrame(tick);
    else dialog?.removeEventListener('close',stop);
  };
  dialog?.addEventListener('close',stop,{once:true});
  frame=requestAnimationFrame(tick);
}
