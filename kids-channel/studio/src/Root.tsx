import {Composition, Still, staticFile} from 'remotion';
import {Episode} from './Episode';
import {ModelSheet} from './ModelSheet';
import type {Data} from './lib';
import {KidReel} from './reel/Reel';
import {KidReelV2} from './reel/ReelV2';
import {JarOnly} from './reel/Reel3D';
const calcReel2 = async () => { const tl = await (await fetch(staticFile('reel/timeline_v2.json'))).json(); return {durationInFrames: tl.frames, props: {tl}}; };
const calcReel = async () => { const tl = await (await fetch(staticFile('reel/timeline.json'))).json(); return {durationInFrames: tl.frames, props: {tl}}; };
const calc = async ({props}: {props: {lang: string; carrier?: string; inverted?: boolean}}) => {
  const d: Data = await (await fetch(staticFile(`${props.lang}/data.json`))).json();
  return {durationInFrames: d.frames, props: {...props, data: props.carrier ? ({...d, host_carrier: props.carrier, host_inverted: !!props.inverted} as Data) : d}};
};
export const RemotionRoot: React.FC = () => (
  <>
    {['en', 'fi'].map((l) => (
      <Composition key={l} id={`proof-${l}`} component={Episode as any} width={1080} height={1920} fps={60}
        durationInFrames={600} defaultProps={{lang: l, data: null}} calculateMetadata={calc as any} />
    ))}
    <Composition id="kid-reel" component={KidReel as any} width={1080} height={1920} fps={60} durationInFrames={600} defaultProps={{tl: null}} calculateMetadata={calcReel as any} />
    <Composition id="kid-reel-v2" component={KidReelV2 as any} width={1080} height={1920} fps={60} durationInFrames={600} defaultProps={{tl: null}} calculateMetadata={calcReel2 as any} />
    <Still id="jar-cut" component={JarOnly} width={600} height={900} />
    <Still id="kid-sheet" component={ModelSheet} width={2000} height={1560} />
    <Still id="kid-sheet-blue" component={ModelSheet} defaultProps={{carrier: "blue"}} width={2000} height={1560} />
  </>
);
