// Simulates AI responses in tests without making external requests.
const originalFetch=globalThis.fetch;
globalThis.fetch=async (url, options) => {
  if (url!=='https://api.openai.com/v1/chat/completions') return originalFetch(url,options);
  const request=JSON.parse(options.body);
  const data=JSON.parse(request.messages[1].content);
  if (data.message==='Simulate outage') throw Error('Simulated service outage');
  const result=data.suggested ? {items:data.suggested} :
    data.message ? {reply:'Your break interval is '+data.profile.breakMinutes+' minutes.'} :
    {observations:['Your entries show a consistent routine.']};
  return new Response(JSON.stringify({choices:[{message:{content:JSON.stringify(result)}}]}),{
    status:200,headers:{'Content-Type':'application/json'}
  });
};
