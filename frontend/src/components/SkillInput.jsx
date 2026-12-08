import { useState } from 'react';
import { skillLabel } from '../lib/format.js';

const SUGGESTIONS = ['React', 'Node.js', 'JavaScript', 'TypeScript', 'PostgreSQL', 'Python', 'SQL', 'CSS', 'Figma', 'React Native', 'Next.js', 'Docker', 'MongoDB', 'Django', 'Tailwind'];

export function SkillInput({ value, onChange, max = 12 }) {
  const [text, setText] = useState('');
  const add = (raw) => {
    const s = raw.trim().toLowerCase();
    if (!s || value.includes(s) || value.length >= max) return;
    onChange([...value, s]);
    setText('');
  };
  return (
    <div className="stack" style={{ '--gap': '8px' }}>
      <div className="chips">
        {value.map((s) => (
          <span className="chip" key={s}>
            {skillLabel(s)}
            <button type="button" aria-label={`Remove ${s}`} onClick={() => onChange(value.filter((x) => x !== s))}>×</button>
          </span>
        ))}
      </div>
      <input
        className="input"
        list="skill-suggestions"
        placeholder="Type a skill and press Enter"
        value={text}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ',') {
            e.preventDefault();
            add(text);
          }
        }}
        onBlur={() => text && add(text)}
      />
      <datalist id="skill-suggestions">
        {SUGGESTIONS.map((s) => <option key={s} value={s} />)}
      </datalist>
    </div>
  );
}
