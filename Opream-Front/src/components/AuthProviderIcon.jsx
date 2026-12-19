import { GitBranch } from "lucide-react";

export default function AuthProviderIcon({ provider }) {
  if (provider === "google") {
    return <span aria-hidden="true" className="bg-gradient-to-br from-blue-600 via-red-500 to-amber-500 bg-clip-text text-xl font-black text-transparent">G</span>;
  }
  if (provider === "microsoft") {
    return (
      <span aria-hidden="true" className="grid grid-cols-2 gap-0.5">
        <span className="h-2.5 w-2.5 bg-[#f25022]" />
        <span className="h-2.5 w-2.5 bg-[#7fba00]" />
        <span className="h-2.5 w-2.5 bg-[#00a4ef]" />
        <span className="h-2.5 w-2.5 bg-[#ffb900]" />
      </span>
    );
  }
  return <GitBranch aria-hidden="true" size={19} />;
}
