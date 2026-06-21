const colors = [
  "from-violet-500 to-fuchsia-500",
  "from-cyan-400 to-blue-500",
  "from-rose-400 to-pink-500",
  "from-amber-400 to-orange-500",
  "from-emerald-400 to-teal-500",
  "from-indigo-400 to-violet-500",
];

export default function Avatar({ name, size = "md", id = 0 }: { name: string; size?: "sm" | "md" | "lg" | "xl"; id?: number }) {
  const sizes = { sm: "w-8 h-8 text-xs", md: "w-10 h-10 text-sm", lg: "w-12 h-12 text-base", xl: "w-16 h-16 text-xl" };
  return (
    <div className={`${sizes[size]} rounded-2xl bg-gradient-to-br ${colors[id % colors.length]} flex items-center justify-center text-white font-bold flex-shrink-0 shadow-sm`}>
      {name.charAt(0)}
    </div>
  );
}
