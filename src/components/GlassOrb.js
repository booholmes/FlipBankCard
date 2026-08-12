import React from 'react';
import Svg, { Defs, RadialGradient, Stop, Rect } from 'react-native-svg';

export default function GlassOrb({ size, color, style, id, peak = 0.5 }) {
  return (
    <Svg
      width={size}
      height={size}
      pointerEvents="none"
      style={[{ position: 'absolute' }, style]}>
      <Defs>
        <RadialGradient id={id} cx="50%" cy="50%" r="50%">
          <Stop offset="0%" stopColor={color} stopOpacity={peak} />
          <Stop offset="55%" stopColor={color} stopOpacity={peak * 0.4} />
          <Stop offset="100%" stopColor={color} stopOpacity={0} />
        </RadialGradient>
      </Defs>
      <Rect width={size} height={size} fill={`url(#${id})`} />
    </Svg>
  );
}
