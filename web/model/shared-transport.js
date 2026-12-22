// Pages is a client. The Worker decides identity and commits all mutations to D1.
export function sharedTransport(endpoint, membership) {
  let version, cached, connected = false;

  async function request(path, body, credential = membership?.token) {
    const response = await fetch(new URL('v1/demo/'+path,endpoint),{
      method:body === undefined ? 'GET':'POST',
      headers:{...(credential ? {Authorization:'Bearer '+credential} : {}),
        ...(body===undefined ? {} : {'Content-Type':'application/json'})},
      body:body===undefined ? undefined : JSON.stringify(body),
      credentials:'omit',cache:'no-store',signal:AbortSignal.timeout(10_000)
    });
    const result=await response.json();
    if (!response.ok) throw Object.assign(Error(result.error),{status:response.status});
    return result;
  }
  return {
    create:key=>request('create',{},key),
    join:code=>request('join',{},code),
    invite:actor=>request('invite',{actor}),
    control:(action,body={})=>request('control/'+action,body),
    async world() {
      try {
        const current=await request('revision');
        if (cached && current.version===version) return {...cached,connected:true};
        const result=await request('world');
        version=result.version;
        cached=result;
        connected=true;
        return {...result,connected};
      } catch (reason) {
        connected=false;
        if (cached && ![401,403].includes(reason.status)) return {...cached,connected};
        throw reason;
      }
    },
    entity:(_actor,key)=>request('entity/'+encodeURIComponent(key)),
    async command(_actor,body) {
      let result;
      try { result=await request('command',body); }
      catch (reason) {
        if (reason.status) throw reason;
        // Keep the exact ID when the first attempt may have been committed.
        result=await request('command',body);
      }
      cached=result;
      version=undefined;
      return {...result,connected:true};
    },
    subscribe(callback) {
      const timer=window.setInterval(callback,1900);
      window.addEventListener('online',callback);
      window.addEventListener('focus',callback);
      return ()=>{
        window.clearInterval(timer);
        window.removeEventListener('online',callback);
        window.removeEventListener('focus',callback);
      };
    }
  };
}
