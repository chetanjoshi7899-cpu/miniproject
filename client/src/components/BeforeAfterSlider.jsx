import React, { useState, useRef } from 'react';

export default function BeforeAfterSlider({ beforeImage, afterImage }) {
  const [position, setPosition] = useState(50);
  const containerRef = useRef(null);

  const handleMove = (event) => {
    if (!containerRef.current) return;

    const rect = containerRef.current.getBoundingClientRect();

    const clientX = event.clientX ??
      event.touches?.[0]?.clientX;

    if (clientX === undefined) return;

    const newPosition = ((clientX - rect.left) / rect.width) * 100;

    setPosition(Math.max(0, Math.min(100, newPosition)));
  };

  if (!beforeImage || !afterImage) {
    return (
      <div className="rounded-xl bg-gray-100 p-6 text-center text-gray-500">
        Before and after photos are not both available yet.
      </div>
    );
  }

  return (
    <div className="w-full">
      <div
        ref={containerRef}
        className="relative w-full overflow-hidden rounded-xl select-none cursor-ew-resize"
        onPointerMove={(event) => {
          if (event.buttons === 1) handleMove(event);
        }}
        onPointerDown={(event) => {
          event.currentTarget.setPointerCapture(event.pointerId);
          handleMove(event);
        }}
        style={{ touchAction: 'pan-y' }}
      >
        <img
          src={afterImage}
          alt="After complaint resolution"
          draggable="false"
          className="block w-full h-80 object-cover"
        />

        <div
          className="absolute inset-0 overflow-hidden"
          style={{ width: `${position}%` }}
        >
          <img
            src={beforeImage}
            alt="Before complaint resolution"
            draggable="false"
            className="absolute inset-0 w-full h-80 object-cover max-w-none"
            style={{
              width: containerRef.current
                ? `${containerRef.current.offsetWidth}px`
                : '100%',
            }}
          />
        </div>

        <div
          className="absolute top-0 bottom-0 w-1 bg-white shadow-lg"
          style={{ left: `${position}%`, transform: 'translateX(-50%)' }}
        >
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 flex h-10 w-10 items-center justify-center rounded-full border-2 border-white bg-blue-600 text-white shadow-lg">
            ↔
          </div>
        </div>

        <span className="absolute top-3 left-3 rounded-md bg-black/70 px-3 py-1 text-sm text-white">
          BEFORE
        </span>

        <span className="absolute top-3 right-3 rounded-md bg-black/70 px-3 py-1 text-sm text-white">
          AFTER
        </span>
      </div>

      <p className="mt-2 text-center text-sm text-gray-500">
        Drag the slider to compare before and after photos.
      </p>
    </div>
  );
}