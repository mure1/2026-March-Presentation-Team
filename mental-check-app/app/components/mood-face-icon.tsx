import { MOODS, type MoodId } from '../lib/moods';

type Props = {
  moodId: MoodId | string;
  size?: number;
  active?: boolean;
};

// 5段階の気持ちを表す表情アイコン（サーバー・クライアント両用）
export default function MoodFaceIcon({ moodId, size = 36, active = true }: Props) {
  const mood = MOODS.find((m) => m.id === moodId) || MOODS[2];
  const strokeColor = active ? mood.color : '#9ca3af';

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="transition-transform duration-200 shrink-0"
      aria-hidden="true"
    >
      <circle
        cx="20"
        cy="20"
        r="16.5"
        stroke={strokeColor}
        strokeWidth="2.2"
        fill={active ? '#ffffff' : 'transparent'}
      />

      {moodId === 'very_good' && (
        <>
          <path
            d="M12.5 16.5C13.2 14.8 15.3 14.8 16 16.5"
            stroke={strokeColor}
            strokeWidth="2.2"
            strokeLinecap="round"
          />
          <path
            d="M24 16.5C24.7 14.8 26.8 14.8 27.5 16.5"
            stroke={strokeColor}
            strokeWidth="2.2"
            strokeLinecap="round"
          />
          <path
            d="M13 22.5C14.5 26.8 25.5 26.8 27 22.5H13Z"
            stroke={strokeColor}
            strokeWidth="2"
            strokeLinejoin="round"
          />
        </>
      )}

      {moodId === 'good' && (
        <>
          <circle cx="14.5" cy="16.5" r="1.7" fill={strokeColor} />
          <circle cx="25.5" cy="16.5" r="1.7" fill={strokeColor} />
          <path
            d="M14 23C16 26 24 26 26 23"
            stroke={strokeColor}
            strokeWidth="2.2"
            strokeLinecap="round"
          />
        </>
      )}

      {moodId === 'normal' && (
        <>
          <circle cx="14.5" cy="16.5" r="1.7" fill={strokeColor} />
          <circle cx="25.5" cy="16.5" r="1.7" fill={strokeColor} />
          <line
            x1="15"
            y1="24"
            x2="25"
            y2="24"
            stroke={strokeColor}
            strokeWidth="2.2"
            strokeLinecap="round"
          />
        </>
      )}

      {moodId === 'tired' && (
        <>
          <path
            d="M12.5 14L16 15"
            stroke={strokeColor}
            strokeWidth="1.8"
            strokeLinecap="round"
          />
          <path
            d="M27.5 14L24 15"
            stroke={strokeColor}
            strokeWidth="1.8"
            strokeLinecap="round"
          />
          <circle cx="14.5" cy="17.5" r="1.6" fill={strokeColor} />
          <circle cx="25.5" cy="17.5" r="1.6" fill={strokeColor} />
          <line
            x1="15.5"
            y1="24.5"
            x2="24.5"
            y2="24.5"
            stroke={strokeColor}
            strokeWidth="2.2"
            strokeLinecap="round"
          />
        </>
      )}

      {moodId === 'hard' && (
        <>
          <path
            d="M12 15L16.5 13.5"
            stroke={strokeColor}
            strokeWidth="1.8"
            strokeLinecap="round"
          />
          <path
            d="M28 15L23.5 13.5"
            stroke={strokeColor}
            strokeWidth="1.8"
            strokeLinecap="round"
          />
          <circle cx="14.5" cy="17.5" r="1.6" fill={strokeColor} />
          <circle cx="25.5" cy="17.5" r="1.6" fill={strokeColor} />
          <path
            d="M14.5 25.5C16.5 23 23.5 23 25.5 25.5"
            stroke={strokeColor}
            strokeWidth="2.2"
            strokeLinecap="round"
          />
        </>
      )}
    </svg>
  );
}
