import React, { useMemo } from 'react';
import { Calculator } from 'lucide-react';
import { detectQuestionFormula, FormulaQuestionInput } from '../game/formulaHint';

interface QuestionFormulaHintProps {
  question: string | FormulaQuestionInput | null | undefined;
  variant?: 'auto' | 'dark';
  compact?: boolean;
  className?: string;
}

export const QuestionFormulaHint: React.FC<QuestionFormulaHintProps> = ({
  question,
  variant = 'auto',
  compact = false,
  className = '',
}) => {
  const hint = useMemo(() => detectQuestionFormula(question), [question]);
  if (!hint) return null;

  const isDark = variant === 'dark';

  return (
    <div
      role="note"
      aria-label={`Rumus ${hint.label}: ${hint.formula}`}
      className={`${
        compact ? 'px-2.5 py-1.5 rounded-xl gap-2 text-[11px]' : 'px-3.5 py-2.5 rounded-2xl gap-2.5 text-xs sm:text-sm'
      } inline-flex items-start text-left border ${
        isDark
          ? 'bg-sky-950/65 border-sky-400/50 text-sky-100'
          : 'bg-blue-50 dark:bg-sky-950/50 border-[#2563EB]/30 dark:border-sky-400/40 text-slate-800 dark:text-sky-100'
      } ${className}`}
    >
      <Calculator
        className={`${compact ? 'w-3.5 h-3.5 mt-0.5' : 'w-4 h-4 mt-0.5'} shrink-0 ${
          isDark ? 'text-[#FACC15]' : 'text-[#2563EB] dark:text-[#FACC15]'
        }`}
      />
      <div className="min-w-0 leading-snug">
        <span
          className={`font-bold uppercase tracking-wider ${
            compact ? 'text-[9px] mr-1.5' : 'text-[10px] mr-2'
          } ${isDark ? 'text-sky-300' : 'text-[#2563EB] dark:text-sky-300'}`}
        >
          Rumus · {hint.label}:
        </span>
        <span
          className={`font-mono font-extrabold tracking-tight ${
            isDark ? 'text-[#FACC15]' : 'text-slate-900 dark:text-[#FACC15]'
          }`}
        >
          {hint.formula}
        </span>
        {hint.note && !compact && (
          <p className={`text-[11px] mt-0.5 ${isDark ? 'text-sky-200/80' : 'text-slate-500 dark:text-sky-200/80'}`}>
            {hint.note}
          </p>
        )}
      </div>
    </div>
  );
};
