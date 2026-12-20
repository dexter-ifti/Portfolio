import Link from "next/link";
import Image from "next/image";
import { digitalBizTech } from "@/constants/profile";

export default function WorkExperience() {
  const experience = digitalBizTech;

  return (
    <section className="mt-8" aria-labelledby="work-experience">
      <h2 id="work-experience" className="text-xl font-bold tracking-[-0.02em] text-white">
        Work Experience
      </h2>
      <article className="mt-3">
        <div className="flex items-start gap-3 md:items-center">
          <Image
            src={experience.image}
            alt=""
            width={40}
            height={40}
            className="h-10 w-10 shrink-0 rounded-md bg-neutral-900 object-contain p-1 dark:bg-transparent dark:p-0"
          />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-baseline justify-between gap-x-3">
              <h3 className="text-lg font-medium text-gray-300">
                <Link href={experience.link} target="_blank" rel="noopener noreferrer" className="hover:underline">
                  {experience.company}
                </Link>
              </h3>
              <p className="text-sm text-gray-300">{experience.location}</p>
            </div>
            <div className="flex flex-wrap items-baseline justify-between gap-x-3">
              <p className="text-sm text-neutral-600 dark:text-neutral-400">{experience.position}</p>
              <p className="font-mono text-xs text-neutral-600 dark:text-neutral-400">{experience.duration}</p>
            </div>
          </div>
        </div>
        <p className="mt-3 text-base leading-6 text-gray-300">{experience.description}</p>
        <details className="mt-2 text-base leading-6 text-gray-400">
          <summary className="control-target w-fit cursor-pointer py-2.5 hover:text-neutral-900 dark:hover:text-white">Responsibilities</summary>
          <ul className="mt-2 list-disc space-y-1 pl-5">
            {experience.responsibilities.map((responsibility) => (
              <li key={responsibility}>{responsibility}</li>
            ))}
          </ul>
        </details>
      </article>
    </section>
  );
}
