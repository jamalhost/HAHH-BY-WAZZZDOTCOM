import React, { useState } from 'react';
import { TouchController } from './TouchController';
import { MotionController } from './MotionController';
import type { PlayroomInputType } from '../types/playroom';

interface HybridControllerProps {
  gameId: string;
  accentColor: string;
  onInput: (inputType: PlayroomInputType, payload?: Record<string, unknown>) => void;
}

export const HybridController: React.FC<HybridControllerProps> = ({
  gameId,
  accentColor,
  onInput,
}) => {
  const [motionDisabled, setMotionDisabled] = useState(false);

  return (
    <div className="space-y-4">
      {!motionDisabled && (
        <MotionController
          gameId={gameId}
          accentColor={accentColor}
          onInput={onInput}
          onFallbackToTouch={() => setMotionDisabled(true)}
        />
      )}
      <TouchController gameId={gameId} accentColor={accentColor} onInput={onInput} />
    </div>
  );
};
