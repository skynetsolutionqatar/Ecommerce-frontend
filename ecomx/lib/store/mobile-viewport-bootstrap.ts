/**
 * Runs on store routes before paint — iOS Safari / in-app browsers (e.g. WhatsApp)
 * sometimes ignore Next viewport metadata or use a wide layout viewport, which
 * shrinks the page into a strip on the left while `position:fixed` chrome stays full width.
 */
export const MOBILE_VIEWPORT_BOOTSTRAP_SCRIPT = `(function(){try{
  var meta=document.querySelector('meta[name="viewport"]');
  if(!meta){meta=document.createElement('meta');meta.setAttribute('name','viewport');(document.head||document.documentElement).appendChild(meta);}
  meta.setAttribute('content','width=device-width,initial-scale=1,minimum-scale=1,viewport-fit=cover');
  var root=document.documentElement;
  root.classList.add('store-mobile-web-doc');
  var sync=function(){
    var vv=window.visualViewport;
    var w=(vv&&vv.width)?vv.width:window.innerWidth;
    var h=(vv&&vv.height)?vv.height:window.innerHeight;
    if(w>0){root.style.setProperty('--store-vw',Math.round(w)+'px');root.style.setProperty('--store-vh',Math.round(h)+'px');}
    var inset=vv?Math.round(window.innerHeight-vv.height-vv.offsetTop):0;
    root.style.setProperty('--store-keyboard-inset',(inset>48?inset:0)+'px');
  };
  sync();
  if(window.visualViewport){
    window.visualViewport.addEventListener('resize',sync);
    window.visualViewport.addEventListener('scroll',sync);
  }
  window.addEventListener('resize',sync);
  window.addEventListener('orientationchange',function(){setTimeout(sync,100);});
}catch(_e){}})();`;