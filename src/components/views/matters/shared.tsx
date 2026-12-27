"use client";


export const getCategoryStyle = (cat: "مدني" | "جنائي" | "عمالي" | "تجاري" | "إداري" | "أسرة" | string) => {
  switch (cat) {
    case "مدني":
      return "bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20";
    case "جنائي":
      return "bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/20";
    case "عمالي":
      return "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20";
    case "تجاري":
      return "bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20";
    case "إداري":
      return "bg-purple-500/10 text-purple-600 dark:text-purple-400 border border-purple-500/20";
    case "أسرة":
      return "bg-pink-500/10 text-pink-600 dark:text-pink-400 border border-pink-500/20";
    default:
      return "bg-stone-500/10 text-stone-600 dark:text-stone-400 border border-stone-500/20";
  }
};

export interface MattersViewProps {
  selectedMatterId?: string | null;
  onCloseMatterModal?: () => void;
  onMatterCreated?: () => void;
  onRequestAddHearing?: (matterId: string) => void;
  onRequestRescheduleHearing?: (matterId: string) => void;
}
