(() => {
  const PREVIEW_ORIGIN='https://n8n-preview-service.internal.n8n.cloud';
  let pending;
  function load() {
    if(customElements.get('n8n-demo'))return Promise.resolve();
    if(pending)return pending;
    pending=new Promise((resolve,reject)=>{
      const link=document.createElement('script');
      link.type='module';
      link.src='https://cdn.jsdelivr.net/npm/@n8n_io/n8n-demo-component/n8n-demo.bundled.js';
      const timer=setTimeout(()=>{link.remove();reject(new Error('Timed out'));},9000);
      link.addEventListener('error',()=>{clearTimeout(timer);link.remove();reject(new Error('Component unavailable'));},{once:true});
      customElements.whenDefined('n8n-demo').then(()=>{clearTimeout(timer);resolve();});
      document.head.append(link);
    }).catch(error=>{pending=null;throw error;});
    return pending;
  }
  window.showPortfolioWorkflow = (target,id) => {
    const data=window.PORTFOLIO_NATIVE?.[id];if(!data)return false;
    const project=window.PORTFOLIO.projects.find(p=>p.id===id);
    const previous=document.createElement('img');previous.className='preview-image';previous.alt=data.name+' preview';previous.src=project.image;
    const wrapper=document.createElement('div');wrapper.className='native-workflow';
    const note=document.createElement('p');note.className='native-status';note.setAttribute('role','status');note.textContent='Loading interactive n8n preview. The screenshot is available while it loads.';
    wrapper.append(previous,note);target.replaceChildren(wrapper);
    const dialog=target.closest('dialog');
    const active=()=>wrapper.isConnected&&dialog.open;
    load().then(()=>{
      if(!active())return;
      const demo=document.createElement('n8n-demo');
      demo.setAttribute('src',PREVIEW_ORIGIN+'/workflows/demo');
      for(const [k,v] of Object.entries({theme:'dark',frame:'false',collapseformobile:'false',hidecanvaserrors:'true',clicktointeract:'false'}))demo.setAttribute(k,v);
      demo.setAttribute('workflow',JSON.stringify(data));
      wrapper.insertBefore(demo,note);
      function fillIframe(){
        const frame=demo.shadowRoot?.querySelector('iframe');
        if(frame){frame.style.width='100%';frame.style.height='100%';frame.style.display='block';}
      }
      demo.updateComplete?.then(fillIframe);
      let timer=setTimeout(()=>finish(false),45000);
      function finish(ok){
        clearTimeout(timer);window.removeEventListener('message',onmessage);
        if(!active())return;
        if(!ok){demo.remove();note.textContent='n8n preview is unavailable. Showing the workflow screenshot.';return;}
        previous.remove();note.textContent='Double-click a node to inspect its available settings.';
      }
      function onmessage(event){
        if(event.origin!==PREVIEW_ORIGIN||event.source!==demo.shadowRoot?.querySelector('iframe')?.contentWindow)return;
        let msg;try{msg=JSON.parse(event.data);}catch{return;}
        if(msg.command==='n8nReady'){fillIframe();finish(true);}
        if(msg.command==='error')finish(false);
      }
      window.addEventListener('message',onmessage);
      dialog.addEventListener('close',()=>{clearTimeout(timer);window.removeEventListener('message',onmessage);},{once:true});
    }).catch(()=>{if(active())note.textContent='n8n preview is unavailable. Showing the workflow screenshot.';});
    return true;
  };
})();