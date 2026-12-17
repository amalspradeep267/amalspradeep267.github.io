// All site content lives here. Edit this file; you shouldn't need to touch index.html or app.js.
window.SITE = {
  profile: {
    name: "Amal S Pradeep",
    shortName: "AP",
    number: "27",                       // "driver number" shown in the HUD
    role: "Robotics Engineer",
    eyebrow: "MS Robotics · Northeastern University",
    tagline: "I design robots from the chassis up: mechanical design, simulation and embedded control, taken from sketch to something that moves.",
    status: "Open to full-time roles · May 2027",
    facts: [
      { label: "Based", value: "Boston, MA" },
      { label: "Studying", value: "MS Robotics, May 2027" },
      { label: "Focus", value: "Mechanical design · Embedded · ROS 2" }
    ],
    resumeUrl: "media/Amal_S_Pradeep_Resume.pdf",   // leave empty to hide the Resume button
    emails: ["souparnikapradeep.a@northeastern.edu"],   // matches the current resume; first one is used by "Get in touch"
    photo: "",                          // e.g. "media/profile.jpg"; empty shows initials
    portrait: "media/portrait.jpg"      // faded inside the hero race track; set to "" to remove it
  },

  links: [
    { label: "GitHub", url: "https://github.com/amalspradeep267" },
    { label: "LinkedIn", url: "http://www.linkedin.com/in/amal-s-pradeep-b26838317" }
  ],

  // Instrument cluster in the Telemetry section. The "main" pod sits in the centre; the rest
  // alternate near-left, near-right, far-left, far-right. 3 or 5 entries look best.
  telemetry: [
    { value: 99.3, min: 90, max: 100, step: 2, decimals: 1, unit: "PCTL", main: true,
      label: "JEE Main percentile", detail: "Top 0.7% of ~1 million candidates in India" },
    { value: 60, min: 0, max: 100, step: 20, unit: "%",
      label: "Faster design iterations", detail: "Underwater ROV" },
    { type: "gear", value: 4, max: 8,
      label: "Dell × NVIDIA GB10 Hackathon", detail: "4th place · Hyperion · team of 4" },
    { value: 30, min: 0, max: 40, step: 10, unit: "+",
      label: "Structural parts released", detail: "Underwater ROV" },
    { value: 94, min: 50, max: 100, step: 10, unit: "%",
      label: "Automotive Systems · NPTEL", detail: "Top 2% · Elite · IIT Madras, India" }
  ],
  // Projects, in order (the 3D model in this section loops every 4 projects, so any number works)
  projects: [
    {
      name: "Frameless BLDC Actuator & Planetary Stage",
      kind: "Original gearbox design · Team of 4 · Built and tested",
      date: "Sep – Dec 2026",
      description: "I designed a 6:1 planetary gearbox from scratch (3 planets, module 0.5) for a direct-drive frameless BLDC actuator, every part of the stage my own. The base actuator was a team build, for which I made the SolidWorks section and exploded views. We 3D-printed the gearbox and bench-tested it: the measured ratio came within 0.9% of nominal, at 78% forward efficiency.",
      summary: "A 6:1 planetary gearbox I designed from scratch for a frameless-motor actuator, built and bench-tested with my team.",
      tags: ["SolidWorks", "Planetary gears", "Frameless BLDC", "moteus", "3D printing", "Python"],
      metric: { value: "78%", label: "Forward efficiency, measured ratio 5.946 for 6:1" },
      image: "media/lab-actuator.jpg",
      model3d: "actuator",          // "View in 3D" opens the CAD walkthrough (actuator3d.js)
      links: []
    },
    {
      name: "One Motor, Two Motions",
      kind: "Original design · Individual · Proof of concept",
      date: "Sep – Dec 2026",
      description: "A dual-output drive I designed from scratch and packaged in a telescoping umbrella. One frameless BLDC motor in the handle drives either a self-locking worm-and-twin-rack lift or a 3.21:1 planetary rotary output, selected by a solenoid-shifted dog clutch. I sized it by virtual work and reflected inertia, and modelled it as a 108-part SolidWorks assembly with scripted CadQuery design checks and 8 GD&T part drawings. A proof of concept, still in progress: designed and analysed, not yet built.",
      summary: "My own proof-of-concept design: one frameless BLDC drives a self-locking lift or a rotary stage through a dog clutch.",
      tags: ["SolidWorks", "CadQuery", "Worm & rack", "Planetary gears", "Dog clutch", "GD&T"],
      metric: { value: "245 mm", label: "Self-locking lift stroke in 3.7 s, by design" },
      image: "media/umbrella.png",
      model3d: "umbrella",          // shows a "View in 3D" button that opens the CAD walkthrough
      links: []
    },
    {
      name: "Hyperion",
      kind: "Hackathon · Team of 4",
      date: "Oct 2026",
      description: "An operations supervisor built from two local LLMs on one Dell Pro Max GB10, running a 20-robot Isaac Sim warehouse with zero cloud model calls. I built the command-center UI: live robot feeds, fleet alerts, commissioning charts and the scheduler on one screen.",
      summary: "Two local LLMs on one GB10 supervising a 20-robot warehouse. I built the command-center UI.",
      tags: ["Python", "vLLM", "Isaac Sim", "Discord", "Dashboard UI"],
      metric: { value: "4th", label: "Place, Dell × NVIDIA GB10 Hackathon" },
      image: "media/hyperion.jpg",
      links: [{ label: "Repo", url: "https://github.com/amalspradeep267/hyperion-gb10-hackathon" }]
    },
    {
      name: "Underwater ROV",
      kind: "Co-op · Mechanical R&D Lead",
      date: "May – Aug 2026",
      description: "Led the mechanical design of a startup's first ROV prototype from a blank sheet to pool trials: chassis, thruster layout around a sealed electronics enclosure, a hydrodynamic cover tuned for CB/CG alignment, and a slide-out electronics rail.",
      summary: "Led mechanical design of a startup's first ROV, from sketches and CFD to pool trials.",
      tags: ["SolidWorks", "Fusion 360", "Flow Simulation", "Pixhawk", "3D printing"],
      metric: { value: "60%", label: "Faster design iterations" },
      image: "media/rov.jpg",
      clip: "media/clips/rov-pool.mp4",   // looping clip on the project stage
      clipNote: "Pool test of the built V1",
      links: [{ label: "Case study", url: "https://github.com/amalspradeep267/underwater-rov-mechanical-design" }]
    },
    {
      name: "Retracting Track Mechanism",
      kind: "Original design · Solo · Robot Mechanics",
      date: "Oct – Nov 2025",
      description: "A mechanism I designed from scratch: a 10-bar linkage paired with a Chebyshev 4-bar that pulls a robot's tracks in while lowering auxiliary wheels to cut drag. I synthesised the linkage, ran the mobility, kinematic and singularity analysis, modelled it in SolidWorks and 3D-printed a working prototype.",
      summary: "A linkage I designed to retract robot tracks and drop auxiliary wheels to cut drag, then analysed and prototyped.",
      tags: ["Linkage synthesis", "MATLAB", "SolidWorks", "3D printing"],
      metric: { value: "200°", label: "Crank range, no internal singularities" },
      image: "media/tracks.jpg",
      clip: "media/clips/tracks.mp4",
      clipNote: "3D-printed model, actuated by hand",
      links: [
        { label: "Repo", url: "https://github.com/amalspradeep267/retracting-track-mechanism" },
        { label: "Video", url: "https://youtu.be/18wIrvqWMg4" }
      ]
    },
    {
      name: "WALL-E Robot",
      kind: "Robotic Sensing & Navigation · Team project",
      date: "Sep – Dec 2025",
      description: "The sensing layer for a differential-drive robot localized with an EKF: a ROS 2 MPU-6050 driver, Arduino encoder and per-wheel PID firmware, a text serial protocol, and 3D-printed sensor mounts.",
      summary: "ROS 2 IMU driver, encoder and PID motor firmware, and sensor mounts for an EKF-localized robot.",
      tags: ["ROS 2", "Python", "Arduino", "PID", "Raspberry Pi"],
      metric: { value: "100 Hz", label: "IMU stream, no dropped messages" },
      image: "media/walle.jpg",
      links: [{ label: "Repo", url: "https://github.com/amalspradeep267/robot-sensing-and-navigation" }]
    },
    {
      name: "DQN vs Double DQN",
      kind: "Reinforcement Learning · Course project",
      date: "Jan – Apr 2026",
      description: "A controlled comparison on CartPole and LunarLander across 5 seeds that measures Q-value overestimation directly. Double DQN reduces the bias in both environments, but whether that helps the policy depends on the task.",
      summary: "Measured Q-value overestimation in DQN vs Double DQN on CartPole and LunarLander over 5 seeds.",
      tags: ["PyTorch", "Gymnasium", "Python"],
      metric: { value: "295.7", label: "Double DQN mean reward on CartPole" },
      image: "media/dqn.jpg",
      links: [{ label: "Repo", url: "https://github.com/amalspradeep267/dqn-vs-double-dqn" }]
    },
    {
      name: "3R Arm Under Gravity",
      kind: "Robot Mechanics · Course project",
      date: "Sep – Dec 2025",
      description: "Forward dynamics of a three-link arm falling from rest, derived with Euler–Lagrange: mass matrix from link Jacobians, gravity vector, and Coriolis terms from Christoffel symbols, integrated in MATLAB.",
      summary: "Euler–Lagrange forward dynamics of a three-link arm falling under gravity, simulated in MATLAB.",
      tags: ["MATLAB", "Lagrangian dynamics", "Simulation"],
      metric: { value: "3-DOF", label: "Derived from scratch" },
      image: "media/arm.jpg",
      clip: "media/clips/arm.mp4",
      clipNote: "MATLAB simulation: the arm falling under gravity",
      links: [
        { label: "Repo", url: "https://github.com/amalspradeep267/3r-arm-gravity-simulation" },
        { label: "Video", url: "https://youtu.be/a26fu7pMk3Y" }
      ]
    },
    {
      name: "CT Scan Super-Resolution",
      kind: "B.Tech thesis · NIT Trichy, India · Team of 2",
      date: "2023 – 2024",
      description: "Two CNNs for chest CT scans: SR-SLRnet, a residual network with sub-pixel upsampling that reconstructs high-resolution scans from low-resolution ones, and EC2Rnet, which classifies them as normal or one of three lung cancers. Tested across downsampling factors from ×2 to ×10 on 900 scans.",
      summary: "Deep-learning super-resolution and lung-cancer classification for chest CT scans.",
      tags: ["TensorFlow / Keras", "CNNs", "Medical imaging", "Python"],
      metric: { value: "34.65 dB", label: "PSNR at ×2, ahead of SRCNN, FSRCNN and VDSR" },
      image: "media/ct-superres.jpg",
      links: []
    },
    {
      name: "Hyperspectral Imaging Review",
      kind: "Journal paper · First author",
      date: "Nov 2024",
      description: "A review of hyperspectral imaging for detecting and telling apart bodily fluids at crime scenes, such as blood, saliva and semen. It compares methods, instruments and findings across the literature, and covers why non-destructive spectral imaging beats traditional forensic tests. Published in Forensic Science International.",
      summary: "First-author review in Forensic Science International on hyperspectral imaging for forensics.",
      tags: ["Hyperspectral imaging", "Forensic science", "Literature review"],
      metric: { value: "Vol. 364", label: "Forensic Science International (Elsevier)" },
      image: "",
      links: [{ label: "Paper", url: "https://doi.org/10.1016/j.forsciint.2024.112227" }]
    }
  ],

  experience: [
    {
      role: "Mechanical R&D Lead (Co-op)",
      org: "Underwater robotics startup",
      date: "May 2026 – Aug 2026",
      points: [
        "Led mechanical design of the V1 underwater vehicle from concept through fabrication",
        "Directed a 3-person mechanical team and released 30+ structural parts in SolidWorks and Fusion 360",
        "Ran flow and structural simulations to diagnose issues found in pool testing of the built V1, cutting iteration turnaround by over 60%",
        "Designed and FDM 3D printed (PLA, ABS) 30+ parts for fast iteration, from prototypes and test fixtures to enclosure, thruster-guard and final vehicle parts",
        "Owned the BOM and manufacturing documentation, and coordinated vendors and fabrication"
      ]
    },
    {
      role: "Trainee Engineer",
      org: "Levvan Engineering & Automation · Chennai, India",
      date: "Aug 2024 – Feb 2025",
      points: [
        "Designed the full SolidWorks model of an industrial tire-cutting machine",
        "Programmed Siemens PLC ladder logic for an automated dual-tank pump system with fail-safe switching",
        "Built HMI screens for real-time monitoring and control of production"
      ]
    },
    {
      role: "Industrial Manufacturing Intern",
      org: "L&T Rubber Machinery · Kanchipuram, India",
      date: "Jul 2023 – Aug 2023",
      points: [
        "Studied tire building and curing machinery through CAD models and the shop floor",
        "Supported quality checks on hydraulic and pneumatic subsystems"
      ]
    }
  ],

  skills: [
    { group: "Design & CAD", items: ["SolidWorks", "Fusion 360", "GD&T drawings", "CadQuery", "BOM management", "DFM"] },
    { group: "Analysis & Simulation", items: ["SolidWorks Flow Simulation", "Structural FEA", "System identification", "Root cause analysis", "MATLAB", "Simulink"] },
    { group: "Fabrication & Hardware", items: ["FDM 3D printing (PLA, ABS)", "Mechanical assembly", "Frameless BLDC motors", "Pixhawk", "Arduino", "Siemens PLC & HMI"] },
    { group: "Software", items: ["Python", "ROS 2", "MATLAB", "Linux", "PyTorch", "Git"] }
  ],

  education: [
    {
      degree: "MS Robotics",
      school: "Northeastern University · Boston, MA",
      date: "Expected May 2027",
      detail: "Mechanics and Control, Control Systems, Sensors and Navigation, Mechatronics, Robot Design"
    },
    {
      degree: "B.Tech Electronics & Communication",
      school: "National Institute of Technology · Tiruchirappalli, India",
      date: "2020 – 2024",
      detail: "Embedded Systems, Microcontrollers, Automotive Systems, Signal Processing, Machine Learning"
    },
    {
      degree: "Fundamentals of Automotive Systems",
      school: "NPTEL · IIT Madras, India",
      date: "Jan – Apr 2024",
      detail: "12-week certification: 94% with Elite distinction, top 2% of 770 certified candidates"
    }
  ],

  contact: {
    heading: "Box, box.",
    body: "I'm looking for full-time roles in robotics and mechanical design starting May 2027. If you're building something that moves, I'd like to hear about it."
  }
};
