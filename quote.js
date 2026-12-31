(function(){
var f=document.getElementById('quote-form'),done=document.getElementById('quote-done');
if(!f||!done)return;
var msg=f.querySelector('.form-msg'),btn=f.querySelector('button[type=submit]'),head=f.previousElementSibling;
var q=new URLSearchParams(location.search);
f.querySelectorAll('input[name=services]').forEach(function(i){if(i.value===q.get('service'))i.checked=true;});
function finish(focus){f.hidden=true;head.hidden=true;done.hidden=false;if(focus)done.focus();}
if(q.get('sent')==='1')finish(false);
function data(){
  var d={services:[]};
  new FormData(f).forEach(function(v,k){if(k==='services')d.services.push(v);else d[k]=v;});
  return d;
}
function fail(text,d){
  msg.textContent=text+' ';
  if(!d)return;
  // Keep the visitor's details: offer the same request as an email, or a call.
  var body='Name: '+d.name+'\nPhone: '+d.phone+'\nProperty type: '+d.property_type+'\nAddress: '+d.address+'\nNeeds: '+d.services.join(', ')+'\nBest time to call: '+d.best_time+'\n\n'+d.details;
  var m=document.createElement('a');m.textContent='Send it as an email';
  m.href='mailto:info@integralsurveillancellc.com?subject=Quote%20request&body='+encodeURIComponent(body);
  var c=document.createElement('a');c.textContent='call 773-443-6694';c.href='tel:+17734436694';
  msg.append(m,' or ',c,'.');
}
f.addEventListener('submit',function(e){
  e.preventDefault();
  var d=data();
  msg.textContent='';btn.disabled=true;btn.textContent='Sending…';
  fetch('/api/quote',{method:'POST',headers:{'Content-Type':'application/json','Accept':'application/json'},body:JSON.stringify(d)})
    .then(function(r){return r.json().catch(function(){return{};}).then(function(j){
      if(r.ok&&j.ok)return finish(true);
      if(r.status===400&&j.error)return fail(j.error);
      fail('Sorry, your request didn’t go through.',d);
    });})
    .catch(function(){fail('Sorry, your request didn’t go through.',d);})
    .then(function(){btn.disabled=false;btn.textContent='Send request';});
});
})();
