import {Composition, Still, staticFile} from 'remotion';
import {RigSheet} from './RigSheet';
import {Episode} from './Episode';
import type {Data} from './lib';
const calc = async ({props}: {props: {lang: string}}) => {
  const d: Data = await (await fetch(staticFile(`${props.lang}/data.json`))).json();
  return {durationInFrames: d.frames, props: {...props, data: d}};
};
export const RemotionRoot: React.FC = () => (
  <>
    {['en', 'fi'].map((l) => (
      <Composition key={l} id={`proof-${l}`} component={Episode as any} width={1080} height={1920} fps={60}
        durationInFrames={600} defaultProps={{lang: l, data: null}} calculateMetadata={calc as any} />
    ))}
    <Still id="lumo-rig" component={RigSheet} width={1920} height={1180} />
  </>
);
