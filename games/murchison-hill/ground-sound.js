// One noise buffer supplies short surface contacts. Distance between pulses
// follows the rider, so a stopped wheel or planted foot is quiet.
export function makeGroundSound(audio){
 const noise=audio.createBuffer(1,Math.ceil(audio.sampleRate*.32),audio.sampleRate);
 const values=noise.getChannelData(0);for(let i=0;i<values.length;i++)values[i]=Math.random()*2-1;
 let stride=0,lastMode='';
 return (run,dt,concrete)=>{
  const mode=run.walk?'walk':run.mode;
  if(lastMode!==mode){lastMode=mode;stride=0}
  const speed=Math.abs(run.v);
  if(speed<.4||run.alt>.2||(!run.walk&&mode==='glider'))return;
  stride+=speed*dt;
  const spacing=run.walk?(speed>4.3?1.08:.8):mode==='bike'?2.6:1.7;
  if(stride<spacing)return;stride%=spacing;
  const snowy=run.mode==='lid',step=run.walk;
  const source=audio.createBufferSource(),filter=audio.createBiquadFilter(),out=audio.createGain();
  source.buffer=noise;filter.type=step&&concrete?'lowpass':'bandpass';
  filter.frequency.value=(step?(snowy?1900:concrete?720:1350):mode==='bike'?(concrete?420:950):snowy?1950:concrete?1650:1100)*(.9+Math.random()*.2);
  filter.Q.value=.74;
  const start=audio.currentTime,end=start+(step?(concrete?.085:.16):.22);
  out.gain.setValueAtTime(.0001,start);out.gain.exponentialRampToValueAtTime(step?.15:.037+Math.min(speed,17)*.003,start+.012);
  out.gain.exponentialRampToValueAtTime(.0001,end);
  source.connect(filter).connect(out).connect(audio.destination);
  source.onended=()=>{source.disconnect();filter.disconnect();out.disconnect()};
  source.start(start);source.stop(end);
 };
}
