"use client";

import { Mail } from "lucide-react";

export default function Footer() {
  const teamMembers = [
    { name: "Atharva", email: "atharvavlad07@gmail.com" },
    { name: "Aryan", email: "aryan@gmail.com" },
    { name: "Tirtha", email: "tirtha@gmail.com" },
  ];

  return (
    <footer className="bg-gray-900 text-gray-300 py-10">
      <div className="max-w-6xl mx-auto px-6">

        <h2 className="text-xl font-semibold mb-6 text-center">Team Members</h2>

        <div className="grid md:grid-cols-3 gap-6 text-center">
          {teamMembers.map((member, index) => (
            <div key={index} className="flex flex-col items-center gap-2">
              <h3 className="text-lg font-medium">{member.name}</h3>

              <a
                href={`mailto:${member.email}`}
                className="flex items-center gap-2 text-gray-400 hover:text-white transition"
              >
                <Mail size={18} />
                {member.email}
              </a>
            </div>
          ))}
        </div>

        <div className="border-t border-gray-700 mt-8 pt-6 text-center text-sm text-gray-400">
          Made by Atharva, Aryan, Tirtha © 2026
        </div>

      </div>
    </footer>
  );
}