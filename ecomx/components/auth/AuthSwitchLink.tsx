import Link from "next/link";

/** Matches ecommerce-mobile-app `AuthSwitchLink` — footer prompt + action link. */
export default function AuthSwitchLink({
  prompt,
  action,
  href,
}: {
  prompt: string;
  action: string;
  href: string;
}) {
  return (
    <p className="py-0.5 text-center text-[13px] text-gray-500">
      {prompt}{" "}
      <Link href={href} className="font-extrabold text-[#0d5d45] hover:underline">
        {action}
      </Link>
    </p>
  );
}