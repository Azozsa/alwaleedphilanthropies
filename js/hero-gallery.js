/* Lightweight three-image hero carousel, controlled by the existing admin heroGallery setting. */
(function(){
 'use strict';
 var host=document.querySelector('.Cover_video__cpW9G');
 if(!host)return;
 var oldVideo=host.querySelector('video');
 if(oldVideo){oldVideo.pause();oldVideo.removeAttribute('autoplay');oldVideo.removeAttribute('src');oldVideo.querySelectorAll('source').forEach(function(s){s.removeAttribute('src');});oldVideo.load();oldVideo.style.display='none';}
 var slides=document.createElement('div');slides.className='ap-hero-gallery';slides.setAttribute('aria-label','Featured images');
 host.appendChild(slides);
 var current=0,timer=null,urls=[];
 function render(list){urls=list.filter(function(x){return typeof x==='string'&&x.trim();}).slice(0,3);if(!urls.length)return;slides.innerHTML=urls.map(function(src,i){var img=document.createElement('img');img.src=src;img.alt='';img.decoding='async';img.loading=i===0?'eager':'lazy';img.fetchPriority=i===0?'high':'low';img.className='ap-hero-slide'+(i===0?' is-active':'');return img.outerHTML;}).join('');var nodes=slides.querySelectorAll('img');if(nodes.length<2)return;timer=setInterval(function(){nodes[current].classList.remove('is-active');current=(current+1)%nodes.length;nodes[current].classList.add('is-active');},5500);}
 fetch('/api/config',{cache:'no-store'}).then(function(r){if(!r.ok)throw Error();return r.json();}).then(function(d){var s=d.settings||{};var list=Array.isArray(s.heroGallery)?s.heroGallery:[];if(!list.length&&s.heroImg)list=[s.heroImg];render(list);}).catch(function(){render(['/assets/media/hero-1-mxshlm41.webp','/assets/media/hero-2-mxshloxd.webp','/assets/media/hero-3-mxshlr9q.webp']);});
 document.addEventListener('visibilitychange',function(){if(document.hidden&&timer){clearInterval(timer);timer=null;}else if(!document.hidden&&urls.length>1&&!timer){timer=setInterval(function(){var nodes=slides.querySelectorAll('img');if(!nodes.length)return;nodes[current].classList.remove('is-active');current=(current+1)%nodes.length;nodes[current].classList.add('is-active');},5500);}});
})();
