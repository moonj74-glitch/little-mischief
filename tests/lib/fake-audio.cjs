// A stand-in for the browser's audio system, for the dependency-free tests. It makes no sound.
// It records what the game asks for (which notes start, when, and how loud the master volume is set),
// so a test can check that nothing is prepared before the player turns sound on, that notes are always
// scheduled ahead of time and on the beat, and that muting really silences everything.
function makeAudio(){
  const log={contexts:0,starts:[],gains:[],resumes:0,suspends:0,ctx:null};
  class Param{
    constructor(value){this.value=value;this.events=[]}
    setValueAtTime(v,t){this.events.push(['set',v,t]);this.value=v}
    exponentialRampToValueAtTime(v,t){if(!(v>0))throw new RangeError('an exponential ramp cannot reach zero or below');this.events.push(['ramp',v,t])}
    setTargetAtTime(v,t,c){this.events.push(['target',v,t,c]);this.value=v}
  }
  class Node{constructor(kind){this.kind=kind;this.to=[]}connect(node){this.to.push(node);return node}}
  class AudioContext{
    constructor(){log.contexts++;log.ctx=this;this.currentTime=0;this.sampleRate=44100;this.state='running';this.destination=new Node('destination')}
    createGain(){const n=new Node('gain');n.gain=new Param(1);log.gains.push(n);return n}
    createOscillator(){
      const n=new Node('osc');n.type='sine';n.frequency=new Param(440);
      n.start=at=>{const first=n.frequency.events[0];log.starts.push({kind:'osc',type:n.type,freq:first?first[1]:n.frequency.value,at,now:this.currentTime,node:n})};
      n.stop=at=>{n.stopAt=at};return n;
    }
    createBufferSource(){const n=new Node('noise');n.start=at=>{log.starts.push({kind:'noise',at,now:this.currentTime,node:n})};n.stop=()=>{};return n}
    createBiquadFilter(){const n=new Node('filter');n.frequency=new Param(350);return n}
    createDynamicsCompressor(){return new Node('compressor')}
    createBuffer(channels,length){return {getChannelData:()=>new Float32Array(length)}}
    resume(){log.resumes++;this.state='running'}
    suspend(){log.suspends++;this.state='suspended'}
  }
  // The master volume is the first gain the game creates; everything else is routed through it.
  log.master=()=>log.gains[0]?log.gains[0].gain:null;
  return {AudioContext,log};
}
module.exports={makeAudio};
