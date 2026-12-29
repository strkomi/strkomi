'use strict';

const $ = selector => document.querySelector(selector);
const $$ = selector => [...document.querySelectorAll(selector)];
const burger = $('.burger');
const nav = $('#nav');
function menu(isOpen) {
  nav.classList.toggle('open', isOpen);
  burger.setAttribute('aria-expanded', String(isOpen));
  burger.setAttribute('aria-label', isOpen ? 'Закрыть меню' : 'Открыть меню');
}
burger.onclick = () => menu(!nav.classList.contains('open'));
document.addEventListener('click', e => {
  if (!burger.contains(e.target) && nav.classList.contains('open')) menu(false);
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && nav.classList.contains('open')) {
    menu(false);
    burger.focus();
  }
});
const info = {
  house: 'Первый этаж / 8 контуров тёплого пола',
  boiler: 'Котельная / 6,4 м²',
  loops: 'Схема укладки / Первый этаж',
  spin: 'Котельная без стен / Потяните в сторону'
};
const panels = $$('[data-view]');
const tabs = $$('[data-tab]');
let selected = 'house';
const leaderLines = $$('.callout').map(label => {
  const box = label.parentElement;
  const pin = label.previousElementSibling;
  const line = document.createElement('span');
  line.className = 'leader';
  line.setAttribute('aria-hidden', 'true');
  box.append(line);
  label.onmouseenter = () => pin.classList.add('active');
  label.onmouseleave = () => pin.classList.remove('active');
  return () => {
    if (box.hidden) return;
    const rect = box.getBoundingClientRect();
    const pt = pin.getBoundingClientRect();
    const tag = label.firstElementChild.getBoundingClientRect();
    const x = pt.left + pt.width/2;
    const y = pt.top + pt.height/2;
    const dx = (label.classList.contains('coil') ? tag.right : tag.left) - x;
    const dy = tag.bottom - y;
    line.style.cssText = 'left:'+(x-rect.left)+'px;top:'+(y-rect.top)+'px;width:'+Math.hypot(dx, dy)+'px;transform:rotate('+Math.atan2(dy,dx)+'rad)';
  };
});
function placeLeaders(){ leaderLines.forEach(fn => fn()); }
if ('ResizeObserver' in window) {
  const observer = new ResizeObserver(placeLeaders);
  panels.forEach(el => observer.observe(el));
}
window.addEventListener('resize', placeLeaders);
if (document.fonts) document.fonts.ready.then(placeLeaders);

const paths = [6361,6325,6349,6329,6345,6341,6333,6337].map(id => $('#house-loop-'+id));
const segments = paths.map(p => p.getAttribute('d').slice(1).split('L').map(s => s.split(' ').map(Number)));
let currentLoop = -1;
const reset = $('#all');
function selectLoop(n){
  currentLoop=n;
  paths.forEach((p,i) => {
    p.classList.toggle('active',i===n);
    p.classList.toggle('dim',n>=0 && i!==n);
  });
  reset.classList.toggle('selected',n>=0);
  reset.textContent = n<0 ? 'Все 8 контуров' : n===0 ? 'Котельная' : 'Контур '+(n+1)+' из 8';
  reset.setAttribute('aria-label', n<0 ? 'Выделить контур котельной' : 'Показать все контуры');
}
function walk(step){ selectLoop(currentLoop<0 ? (step===1 ? 0 : 7) : (currentLoop+step+8)%8); }
$$('[data-walk]').forEach(btn => btn.onclick=() => walk(+btn.dataset.walk));
reset.onclick=() => selectLoop(currentLoop<0 ? 0 : -1);
const plan = $('.plan-art svg');
plan.addEventListener('click',e => {
  const bounds = plan.getBoundingClientRect();
  const x = (e.clientX-bounds.left)*1280/bounds.width;
  const y = (e.clientY-bounds.top)*1024/bounds.height;
  // Find the closest pipe centreline, including taps in the spaces between turns.
  let near = -1;
  let distance = Math.min(90,22*1280/bounds.width);
  segments.forEach((s,j) => {
    for(let i=1;i<s.length;i++){
      const [a,b]=s[i-1], dx=s[i][0]-a, dy=s[i][1]-b;
      const t=Math.max(0, Math.min(1, ((x-a)*dx+(y-b)*dy)/(dx*dx+dy*dy||1)));
      const d=Math.hypot(x-a-dx*t,y-b-dy*t);
      if(d<distance){distance=d;near=j;}
    }
  });
  selectLoop(near===currentLoop ? -1 : near);
});
selectLoop(-1);

const spin = $('#spin');
const frames = new Map();
let frame = 0, drag = null;
const file = n => 'assets/spin/'+String(n).padStart(2,'0')+'.webp';
function loadFrame(n) {
  if (frames.has(n)) return frames.get(n);
  const el=new Image();
  frames.set(n,el);
  el.onload=() => {if(frame===n) spin.src=el.src;};
  el.onerror=() => frames.delete(n);
  el.src=file(n);
  return el;
}
function turn(n) {
  frame=(n%36+36)%36;
  const image=loadFrame(frame);
  if(image.complete && image.naturalWidth) spin.src=image.src;
  [-1,1,-2,2].forEach(diff => loadFrame((frame+36+diff)%36));
}
$$('[data-spin]').forEach(btn => btn.onclick=() => turn(frame+Number(btn.dataset.spin)));
spin.addEventListener('pointerdown',e => {
  if(!e.isPrimary || e.button!==0) return;
  drag={x:e.clientX,at:frame};
  spin.setPointerCapture(e.pointerId);
});
spin.addEventListener('pointermove',e => {
  if(drag && e.isPrimary) turn(drag.at+Math.round((e.clientX-drag.x)*36/spin.clientWidth));
});
for(const event of ['pointerup','pointercancel','lostpointercapture']) spin.addEventListener(event,() => drag=null);
function show(id,focus=false) {
  const activeTab = tabs.find(btn=>btn.dataset.tab===id);
  if(!activeTab) return;
  selected=id;
  tabs.forEach(btn=>btn.setAttribute('aria-pressed',String(btn===activeTab)));
  panels.forEach(p=>p.hidden=p.dataset.view!==id);
  $('#caption').textContent=info[id];
  if(id==='spin') turn(frame);
  if(id==='loops') selectLoop(-1);
  placeLeaders();
  if(focus) activeTab.focus({preventScroll:true});
}
tabs.forEach(b => b.onclick=()=>show(b.dataset.tab));
$$('[data-show]').forEach(b=>b.onclick=()=>show(b.dataset.show,true));
$$('[data-jump]').forEach(b=>b.onclick=()=>{
  show(b.dataset.jump,true);
  $('#viewer').scrollIntoView({block:'center'});
});
$('.hero').addEventListener('keydown',e=>{
  if(!['ArrowLeft','ArrowRight'].includes(e.key) || !e.target.closest('.viewer,.views')) return;
  const step = e.key==='ArrowRight' ? 1 : -1;
  if(selected==='loops') walk(step);
  else if(selected==='spin') turn(frame+step);
  else return;
  e.preventDefault();
});
show('house');

const gallery=$('#lightbox');
const drawings=$$('[data-sheet]');
const names={boiler:'Сводная схема сетей котельной',floor:'Схема сетей второго этажа',water:'Обвязка вводного узла ХВС'};
let sheetIndex=0;
function zoomSheet(on){
  $('.paper').classList.toggle('big',on);
  $('#scale').textContent=on?'Уменьшить':'Увеличить';
  $('.paper').scrollTo(0,0);
}
function changeSheet(index){
  sheetIndex=(index+drawings.length)%drawings.length;
  const id=drawings[sheetIndex].dataset.sheet;
  drawings.forEach((d,i)=>d.setAttribute('aria-pressed',String(i===sheetIndex)));
  $('#sheet-title').textContent=names[id];
  for(const image of [$('#sheet'),$('#full-sheet')]){
    image.src='assets/drawings/'+id+'.jpg';
    image.alt=names[id];
  }
  zoomSheet(false);
}
drawings.forEach((d,i)=>d.onclick=()=>changeSheet(i));
$('#zoom').onclick=()=>{changeSheet(sheetIndex);gallery.showModal();};
$('#scale').onclick=()=>zoomSheet(!$('.paper').classList.contains('big'));
$$('[data-sheet-step]').forEach(b=>b.onclick=()=>changeSheet(sheetIndex+Number(b.dataset.sheetStep)));
gallery.addEventListener('keydown',e=>{
  if(!$('.paper').classList.contains('big') && ['ArrowLeft','ArrowRight'].includes(e.key)){
    e.preventDefault();
    changeSheet(sheetIndex+(e.key==='ArrowLeft'?-1:1));
  }
});
$$('[data-close]').forEach(b=>b.onclick=()=>b.closest('dialog').close());
$$('dialog').forEach(box=>box.addEventListener('click',event=>{
  if(event.target!==box)return;
  const r=box.getBoundingClientRect();
  if(event.clientX<r.left || event.clientX>r.right || event.clientY<r.top || event.clientY>r.bottom)box.close();
}));

// Copy the visible address without launching an external mail handler.
const copyEmail = $('#copy-email');
const contactEmail = $('#contact-email');
const copyStatus = $('.copy-status');
const copyLabel = copyEmail.querySelector('span');
const originalLabel = copyLabel.textContent;
let copyTimeout;
copyEmail.hidden = false;
function resetEmailButton(){
  copyLabel.textContent = originalLabel;
  copyEmail.classList.remove('is-copied');
  copyStatus.textContent = '';
  copyStatus.classList.remove('sr-only');
}
copyEmail.addEventListener('click',async()=>{
  clearTimeout(copyTimeout);
  resetEmailButton();
  const address = contactEmail.textContent.trim();
  try {
    await navigator.clipboard.writeText(address);
  } catch {
    // Embedded previews and some browsers restrict clipboard access.
    const selection = window.getSelection();
    if (selection) {
      const range = document.createRange();
      range.selectNodeContents(contactEmail);
      selection.removeAllRanges();
      selection.addRange(range);
    }
    let copied = false;
    try {
      copied = selection?.toString() === address && document.execCommand('copy');
    } catch { /* Leave the address selected for manual copying. */ }
    if (!copied) {
      copyStatus.textContent = 'Скопируйте адрес вручную и вставьте его в поле «Кому» в своей почте.';
      return;
    }
    selection.removeAllRanges();
  }
  copyEmail.classList.add('is-copied');
  copyLabel.textContent = 'Адрес скопирован';
  copyStatus.classList.add('sr-only');
  copyStatus.textContent = 'Адрес ' + address + ' скопирован';
  copyTimeout = setTimeout(resetEmailButton,3200);
});
