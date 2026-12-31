// Slideshow, gentle motion and the homepage 3D scene. The site works without any of it.
(function(){
var root=document.documentElement,reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
function get(k){try{return localStorage.getItem(k);}catch(e){return null;}}
function set(k,v){try{localStorage.setItem(k,v);}catch(e){}}
var still=get('motion')==='off',watch=[];
root.classList.toggle('still',still);

// one switch for the scene, the slideshow and the drifting backgrounds
var sw=document.querySelector('.motion-btn');
function label(){if(sw){sw.setAttribute('aria-pressed',still?'true':'false');sw.querySelector('span').textContent=still?'Play motion':'Pause motion';}}
if(sw&&!reduce){sw.hidden=false;label();sw.addEventListener('click',function(){still=!still;set('motion',still?'off':'on');root.classList.toggle('still',still);label();watch.forEach(function(f){f(still);});});}

// 3D scene: starts after the page has loaded, and only where it can run well
var host=document.querySelector('.hero3d'),cv=host&&host.querySelector('canvas');
if(cv){
  var saver=navigator.connection&&navigator.connection.saveData;
  var go=function(){import('/hero-scene.js?v=1').then(function(m){var s=m.start(host,cv,{still:reduce,paused:still});watch.push(function(p){s.pause(p);});}).catch(function(){});};
  if(!saver){if(document.readyState==='complete')setTimeout(go,50);else addEventListener('load',function(){setTimeout(go,50);});}
}

// slideshow
document.querySelectorAll('.show').forEach(function(el){
  var slides=[].slice.call(el.querySelectorAll('.slide')),dots=[].slice.call(el.querySelectorAll('.dot')),i=0,timer=0,hold=false,off=reduce||still,seen=true;
  function to(n){i=(n+slides.length)%slides.length;slides.forEach(function(s,k){s.classList.toggle('on',k===i);s.inert=k!==i;});dots.forEach(function(d,k){if(k===i)d.setAttribute('aria-current','true');else d.removeAttribute('aria-current');});}
  function run(){clearInterval(timer);timer=0;var play=!off&&!hold&&seen;el.classList.toggle('playing',play);if(play)timer=setInterval(function(){to(i+1);},6000);}
  function pick(n){to(n);off=true;run();}
  el.classList.add('ready');
  dots.forEach(function(d,k){d.addEventListener('click',function(){pick(k);});});
  el.querySelector('.prev').addEventListener('click',function(){pick(i-1);});
  el.querySelector('.next').addEventListener('click',function(){pick(i+1);});
  el.addEventListener('mouseenter',function(){hold=true;run();});el.addEventListener('mouseleave',function(){hold=false;run();});
  el.addEventListener('focusin',function(){hold=true;run();});el.addEventListener('focusout',function(){hold=false;run();});
  var x0=null;
  el.addEventListener('touchstart',function(e){x0=e.touches[0].clientX;},{passive:true});
  el.addEventListener('touchend',function(e){if(x0===null)return;var d=e.changedTouches[0].clientX-x0;x0=null;if(Math.abs(d)>45)pick(i+(d<0?1:-1));},{passive:true});
  if('IntersectionObserver' in window)new IntersectionObserver(function(e){seen=e[0].isIntersecting;run();},{threshold:.3}).observe(el);
  watch.push(function(p){off=p;run();});
  to(0);run();
});

if(reduce)return;

// cards lean toward the pointer
if(matchMedia('(hover:hover) and (pointer:fine)').matches)document.querySelectorAll('a.card').forEach(function(c){
  c.classList.add('tilt');
  c.addEventListener('pointermove',function(e){if(still)return;var r=c.getBoundingClientRect(),x=(e.clientX-r.left)/r.width-.5,y=(e.clientY-r.top)/r.height-.5;c.style.transform='perspective(900px) rotateX('+(-y*7).toFixed(2)+'deg) rotateY('+(x*9).toFixed(2)+'deg) translateY(-3px)';});
  c.addEventListener('pointerleave',function(){c.style.transform='';});
});

// content below the first screen eases in as it is reached
if('IntersectionObserver' in window&&!still){
  var io=new IntersectionObserver(function(es){es.forEach(function(e){if(!e.isIntersecting)return;io.unobserve(e.target);var t=e.target;t.classList.add('rv-in');setTimeout(function(){t.classList.remove('rv','rv-in');t.style.removeProperty('--d');},1100);});},{rootMargin:'0px 0px -8% 0px'});
  document.querySelectorAll('main .section .head,main .section .card,main .split>*,main .steps li,main .panel,main .show,main .facts>div,main .cta-card').forEach(function(t){
    if(t.closest('.quote-grid')||t.getBoundingClientRect().top<innerHeight)return;
    var n=[].indexOf.call(t.parentNode.children,t);t.style.setProperty('--d',Math.min(n,3)*80+'ms');t.classList.add('rv');io.observe(t);
  });
}
})();
