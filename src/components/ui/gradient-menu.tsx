"use client";

import React, { type CSSProperties, type ReactNode } from "react";
import {
  IoHomeOutline,
  IoVideocamOutline,
  IoCameraOutline,
  IoShareSocialOutline,
  IoHeartOutline,
} from "react-icons/io5";

const menuItems = [
  { title: "Home", icon: <IoHomeOutline />, gradientFrom: "#a955ff", gradientTo: "#ea51ff" },
  { title: "Video", icon: <IoVideocamOutline />, gradientFrom: "#56CCF2", gradientTo: "#2F80ED" },
  { title: "Photo", icon: <IoCameraOutline />, gradientFrom: "#FF9966", gradientTo: "#FF5E62" },
  { title: "Share", icon: <IoShareSocialOutline />, gradientFrom: "#80FF72", gradientTo: "#7EE8FA" },
  { title: "Tym", icon: <IoHeartOutline />, gradientFrom: "#ffa9c6", gradientTo: "#f434e2" },
];

export default function GradientMenu() {
  return (
    <div className="flex justify-center items-center min-h-screen bg-slate-900">
      <ul className="flex gap-6">
        {menuItems.map(({ title, icon, gradientFrom, gradientTo }, idx) => (
          <li
            key={idx}
            style={
              {
                "--gradient-from": gradientFrom,
                "--gradient-to": gradientTo,
              } as CSSProperties
            }
            className="relative w-[60px] h-[60px] bg-white shadow-lg rounded-full flex items-center justify-center transition-all duration-500 hover:w-[180px] hover:shadow-none group cursor-pointer"
          >
            {/* Gradient background on hover */}
            <span className="absolute inset-0 rounded-full bg-[linear-gradient(45deg,var(--gradient-from),var(--gradient-to))] opacity-0 transition-all duration-500 group-hover:opacity-100" />
            {/* Blur glow */}
            <span className="absolute top-[10px] inset-x-0 h-full rounded-full bg-[linear-gradient(45deg,var(--gradient-from),var(--gradient-to))] blur-[15px] opacity-0 -z-10 transition-all duration-500 group-hover:opacity-50" />

            {/* Icon */}
            <span className="relative z-10 transition-all duration-500 group-hover:scale-0 delay-0">
              <span className="text-2xl text-gray-500">{icon}</span>
            </span>

            {/* Title */}
            <span className="absolute text-white uppercase tracking-wide text-sm transition-all duration-500 scale-0 group-hover:scale-100 delay-150">
              {title}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export interface GradientActionButtonProps {
  label: string;
  title?: string;
  icon: ReactNode;
  gradientFrom: string;
  gradientTo: string;
  onClick?: () => void;
  disabled?: boolean;
  /** Tailwind hover width class (e.g. "hover:w-[126px]") */
  hoverWidthClass?: string;
  /** Text color on hover gradient (defaults to white) */
  hoverTextClass?: string;
  /** Optional base background class (defaults to white) */
  baseClass?: string;
}

/**
 * Compact toolbar button inspired by GradientMenu:
 * circular icon button at rest -> expands into a glowing gradient pill with label on hover.
 */
export const GradientActionButton: React.FC<GradientActionButtonProps> = ({
  label,
  title,
  icon,
  gradientFrom,
  gradientTo,
  onClick,
  disabled = false,
  hoverWidthClass = "hover:w-[128px]",
  hoverTextClass = "text-white",
  baseClass = "bg-white border border-slate-200/80 shadow-sm",
}) => {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      title={title || label}
      aria-label={label}
      style={
        {
          "--gradient-from": gradientFrom,
          "--gradient-to": gradientTo,
        } as CSSProperties
      }
      className={`relative h-9 w-9 ${baseClass} rounded-full flex items-center justify-center transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${hoverWidthClass} hover:border-transparent hover:shadow-none group cursor-pointer active:scale-95 disabled:opacity-60 disabled:cursor-not-allowed`}
    >
      {/* Gradient background on hover */}
      <span className="absolute inset-0 rounded-full bg-[linear-gradient(45deg,var(--gradient-from),var(--gradient-to))] opacity-0 transition-opacity duration-500 group-hover:opacity-100" />

      {/* Soft blur glow beneath pill */}
      <span className="absolute top-[6px] inset-x-1 h-full rounded-full bg-[linear-gradient(45deg,var(--gradient-from),var(--gradient-to))] blur-[12px] opacity-0 -z-10 transition-opacity duration-500 group-hover:opacity-55 pointer-events-none" />

      {/* Icon */}
      <span className="relative z-10 flex items-center justify-center transition-all duration-300 group-hover:scale-0 group-hover:opacity-0 delay-0">
        {icon}
      </span>

      {/* Label revealed on hover */}
      <span
        className={`absolute z-10 ${hoverTextClass} font-bold uppercase tracking-wider text-[10.5px] whitespace-nowrap transition-all duration-300 scale-0 opacity-0 group-hover:scale-100 group-hover:opacity-100 delay-100`}
      >
        {label}
      </span>
    </button>
  );
};
