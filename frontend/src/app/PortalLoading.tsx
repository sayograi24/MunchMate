import LoadingSpinner from "../components/ui/LoadingSpinner";

export default function PortalLoading() {
  return <div className="grid min-h-screen place-items-center bg-surface"><LoadingSpinner label="Loading portal" /></div>;
}
