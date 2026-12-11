import {Composition, Still, staticFile} from 'remotion';
import {Episode} from './Episode';
import {ModelSheet} from './ModelSheet';
import type {Data} from './lib';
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
    <Still id="kid-sheet" component={ModelSheet} width={2000} height={1560} />
    <Still id="kid-sheet-blue" component={ModelSheet} defaultProps={{carrier: "blue"}} width={2000} height={1560} />
  </>
);
