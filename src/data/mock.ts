import type { InternshipApplication, PricingTier, ResumeAsset, ResumeAnalysis } from "@/types";

export const pricingTiers: PricingTier[] = [
  {
    name: "Free Scan",
    price: "$0",
    description: "Great for a first pass before internship season ramps up.",
    features: [
      "1 resume scan per week",
      "Basic ATS match score",
      "Skill gap summary",
      "Limited cover letter draft",
    ],
    cta: "Start Free",
  },
  {
    name: "Pro Optimize",
    price: "$19/mo",
    description: "For students applying across software, embedded, and robotics roles.",
    features: [
      "Unlimited resume scans",
      "AI bullet rewriting",
      "ATS-ready PDF exports",
      "Internship tracker",
      "Engineering templates",
    ],
    cta: "Upgrade to Pro",
    highlighted: true,
  },
  {
    name: "Campus Team",
    price: "$79/mo",
    description: "For clubs, bootcamps, and student organizations supporting cohorts.",
    features: [
      "5 admin seats",
      "Shared analytics",
      "Payment verification tools",
      "Priority support",
    ],
    cta: "Contact Sales",
  },
];

export const resumeLibrary: ResumeAsset[] = [
  { id: "r1", title: "Embedded Systems Resume", specialty: "Firmware / Controls", updatedAt: "2h ago", score: 91 },
  { id: "r2", title: "Robotics Internship Resume", specialty: "ROS / Perception", updatedAt: "Yesterday", score: 87 },
  { id: "r3", title: "Software Engineering Resume", specialty: "Full-stack / APIs", updatedAt: "3 days ago", score: 84 },
];

export const internshipTracker: InternshipApplication[] = [
  { id: "a1", company: "Tesla", role: "Controls Intern", status: "Interview", date: "May 20", focus: "PID tuning and CAN systems" },
  { id: "a2", company: "NVIDIA", role: "Robotics Software Intern", status: "Applied", date: "May 11", focus: "Perception, CUDA, C++" },
  { id: "a3", company: "Anduril", role: "Autonomy Intern", status: "Saved", date: "May 24", focus: "ROS2, path planning, sensing" },
];

export const sampleAnalysis: ResumeAnalysis = {
  matchScore: 88,
  strengths: [
    "Strong alignment with Python, C++, and robotics stack keywords.",
    "Projects demonstrate hardware and software integration, which is rare for student resumes.",
    "Experience bullets quantify testing and iteration speed.",
  ],
  gaps: [
    "The job description emphasizes simulation and your current resume underplays Gazebo and ROS2.",
    "Your leadership impact is present but not called out in the summary section.",
    "Safety-critical validation work should be clearer for ATS and recruiter scans.",
  ],
  rewrittenBullets: [
    "Built a ROS2 perception pipeline that reduced object detection latency by 27% across indoor robotics test runs.",
    "Integrated motor control firmware with sensor feedback loops, improving waypoint accuracy from 82% to 94%.",
    "Designed automated regression tests for embedded modules, cutting verification time by 40% before demos.",
  ],
  improvedSummary:
    "Engineering student focused on robotics, embedded systems, and production-ready software, with hands-on experience shipping autonomous project work across sensing, control, and testing.",
  suggestedSkills: ["ROS2", "Gazebo", "CAN bus", "OpenCV", "Embedded Linux", "CI for robotics"],
  projectDescriptions: [
    "Autonomous rover with sensor fusion, waypoint navigation, and diagnostics dashboard for repeatable testing.",
    "Robotic arm calibration project using inverse kinematics and computer vision for object alignment tasks.",
  ],
  atsNotes: [
    "Use standard section titles like Experience, Projects, Skills, and Education.",
    "Avoid graphics-heavy layouts for ATS-first submissions.",
    "Repeat core role keywords naturally in projects and summary.",
  ],
};
