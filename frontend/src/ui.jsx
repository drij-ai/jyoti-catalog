const B = {
  in_stock: ["In stock", "text-green-700 bg-green-50", "bg-green-500"],
  low_stock: ["Low stock", "text-orange-700 bg-orange-50", "bg-orange-500"],
  out_of_stock: ["Out of stock", "text-gray-500 bg-gray-100", "bg-gray-400"],
};
export const Badge = ({ s, n }) => (
  <span className={`inline-flex items-center gap-1.5 text-[11px] font-semibold px-2 py-0.5 rounded-full whitespace-nowrap ${B[s][1]}`}>
    <i className={`w-1.5 h-1.5 rounded-full ${B[s][2]}`} />
    {s === "low_stock" && n != null ? `Only ${n} left` : B[s][0]}
  </span>
);
export const rs = (n) => "₹" + Number(n).toLocaleString("en-IN");
export const Thumb = ({ src, className = "" }) =>
  src ? <img src={src} alt="" loading="lazy" className={`object-cover ${className}`} />
      : <div className={`bg-gradient-to-br from-gray-50 to-gray-200 flex items-center justify-center text-3xl opacity-80 ${className}`}>💡</div>;
