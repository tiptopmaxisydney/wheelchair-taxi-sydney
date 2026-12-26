export const whyChooseUs = [
  {
    title: "Accessible Vehicles for Different Mobility Requirements",
    description:
      "Every passenger has different accessibility needs. Our wheelchair transport service supports passengers travelling with standard manual wheelchairs, large powered wheelchairs, mobility scooters and other mobility equipment. Our booking team will discuss your requirements before confirming your trip.",
  },
  {
    title: "Experienced Drivers Who Understand Accessibility",
    description:
      "Our drivers understand the importance of safe wheelchair loading, correct positioning, passenger comfort and careful assistance during pickup and drop-off. We focus on providing a respectful travel experience for passengers, carers and family members.",
  },
  {
    title: "Reliable Pre-Booked Transport",
    description:
      "Many wheelchair passengers travel for important appointments where timing matters. We recommend pre-booking for hospital appointments, specialist visits, airport transfers, nursing home transfers, regular NDIS transport and important family events.",
  },
];

export const howItWorks = [
  {
    step: "01",
    title: "Booking Confirmation",
    items: [
      "Pickup location",
      "Destination",
      "Preferred pickup time",
      "Wheelchair type",
      "Passenger numbers",
      "Special assistance requirements",
    ],
  },
  {
    step: "02",
    title: "Vehicle Allocation",
    intro: "We assign a suitable wheelchair accessible vehicle based on:",
    items: ["Wheelchair size", "Passenger numbers", "Luggage requirements", "Journey distance", "Pickup location"],
  },
  {
    step: "03",
    title: "Safe Boarding",
    intro: "When the driver arrives they will:",
    items: [
      "Position the vehicle safely",
      "Deploy the wheelchair ramp or lift (where fitted)",
      "Assist with boarding if requested",
      "Secure the wheelchair using the vehicle's restraint system",
      "Confirm passengers are seated safely before departure",
    ],
  },
  {
    step: "04",
    title: "Comfortable Travel",
    intro: "During your journey our drivers aim to provide:",
    items: [
      "Smooth driving",
      "Direct routes where practical",
      "Assistance when arriving at your destination",
      "Respectful and professional customer service",
    ],
  },
];

export const fleetTypes = [
  {
    title: "Large Powered Wheelchair",
    image: "/images/large-powered-wheelchair.webp",
    description:
      "Our fleet includes wheelchair accessible vehicles that can accommodate many large powered wheelchairs, subject to vehicle availability and equipment dimensions.",
  },
  {
    title: "Mobility Scooter",
    image: "/images/mobility-scooter.webp",
    description:
      "Vehicles suitable for many three and four-wheel mobility scooters are available, subject to scooter dimensions, combined weight, securement compatibility and vehicle availability.",
  },
  {
    title: "Manual Wheelchair",
    image: "/images/manual-wheelchair.webp",
    description:
      "Vehicles suitable for most standard manual wheelchairs are available, subject to wheelchair dimensions, securement compatibility and vehicle availability.",
  },
  {
    title: "Powered Wheelchair",
    image: "/images/powered-wheelchair.webp",
    description:
      "Vehicles suitable for many powered wheelchairs are available, subject to wheelchair dimensions, combined weight, securement compatibility and vehicle availability.",
  },
];

export const serviceAreas = [
  {
    title: "Wheelchair Transport Parramatta",
    description: "Accessible transport across Parramatta and the wider Western Sydney business and hospital precinct, with regular runs to Westmead Hospital.",
  },
  {
    title: "Wheelchair Transport Blacktown",
    description: "Reliable wheelchair accessible transport for Blacktown families, connecting to Blacktown Hospital and surrounding NDIS support services.",
  },
  {
    title: "Wheelchair Transport Liverpool",
    description: "Accessible transport throughout Liverpool and South West Sydney, supporting residents attending Liverpool Hospital and local specialists.",
  },
  {
    title: "Wheelchair Transport Penrith",
    description: "Wheelchair accessible transport across Penrith and the Blue Mountains foothills, built for longer-distance medical and family trips.",
  },
  {
    title: "Wheelchair Transport Campbelltown",
    description: "Dependable wheelchair transport for Campbelltown and Macarthur, including transport to Campbelltown Hospital.",
  },
  {
    title: "Wheelchair Transport Chatswood",
    description: "Premium accessible transport across Chatswood and the North Shore, ideal for specialist appointments and business travel.",
  },
  {
    title: "Wheelchair Transport Bondi",
    description: "Comfortable wheelchair accessible rides across Bondi and the Eastern Suburbs, from beachside outings to medical visits.",
  },
  {
    title: "Wheelchair Transport Sydney CBD",
    description: "Fast, professional wheelchair transport through the Sydney CBD, built around traffic conditions and event schedules.",
  },
];

export const fleetIncludes = [
  "Wheelchair accessible vans for individual and group travel",
  "Vehicles suitable for manual wheelchairs",
  "Vehicles designed for many powered wheelchairs",
  "Mobility scooter transport options",
  "Airport transfer vehicles with luggage capacity",
  "Hospital and medical transport vehicles",
  "Family-friendly accessible vehicles for accompanying passengers",
];

export const wheelchairInfoPoints = [
  "Manual or powered wheelchair",
  "Mobility scooter",
  "Approximate width",
  "Approximate length",
  "Approximate height",
  "Estimated weight",
  "Folding or non-folding",
  "Additional mobility equipment",
];

export const bookingSteps = [
  "Contact us online or by phone.",
  "Tell us your pickup and destination.",
  "Let us know your wheelchair or mobility device details.",
  "Receive your fare quote and booking confirmation.",
  "We assign a suitable vehicle.",
  "Your driver arrives at the scheduled time.",
  "Travel safely to your destination.",
];

export const driverAssistance = [
  "Helping passengers enter and exit the vehicle",
  "Loading mobility equipment where appropriate",
  "Assisting with luggage",
  "Airport pickup assistance",
  "Hospital collection and drop-off",
  "Assistance for elderly passengers",
  "Support for carers travelling with passengers",
];

export const organisationsWeAssist = [
  "Private individuals",
  "Older Australians",
  "Families travelling together",
  "Hospital patients",
  "Medical specialists",
  "Rehabilitation centres",
  "Aged care facilities",
  "Disability support organisations",
  "Community transport coordinators",
  "Corporate clients",
  "Sydney Airport travellers",
  "Cruise terminal passengers",
];

export type Faq = { question: string; answer: string };

export const faqColumns: Faq[][] = [
  [
    {
      question: "How do I book a wheelchair taxi in Sydney?",
      answer:
        "You can book by contacting our team with your travel details, wheelchair requirements and preferred pickup time. We recommend booking in advance for medical, airport and aged care trips.",
    },
    {
      question: "Do wheelchair taxis operate at Sydney Airport?",
      answer: "Yes. We provide wheelchair accessible transfers to and from Sydney's domestic and international terminals.",
    },
    {
      question: "Can your vehicles transport powered wheelchairs?",
      answer: "Yes. Just let us know your powered wheelchair's details when booking so we can arrange the right vehicle.",
    },
  ],
  [
    {
      question: "Can you provide wheelchair transport from nursing homes?",
      answer: "Yes. We assist passengers travelling from nursing homes, aged care facilities and supported accommodation across Sydney.",
    },
    {
      question: "How many wheelchairs can your vehicles carry?",
      answer: "Capacity depends on the vehicle and wheelchair type. Get in touch with your details and we'll arrange the most suitable option.",
    },
    {
      question: "Do you provide NDIS wheelchair transport?",
      answer: "Yes. We assist NDIS participants with transport for appointments, community activities and regular travel.",
    },
  ],
];

export const footerServices = [
  { label: "Hospital Transport", href: "/hospital-transport-sydney/" },
  { label: "Medical Appointment Transport", href: "/medical-appointment-transport-sydney/" },
  { label: "Sydney Airport Wheelchair Transport", href: "/wheelchair-taxi-airport-sydney/" },
  { label: "Aged Care Transport", href: "/aged-care-transport-sydney/" },
  { label: "NDIS Wheelchair Transport", href: "/ndis-transport-sydney/" },
  { label: "Wheelchair Accessible Transport", href: "/wheelchair-accessible-taxi/" },
  { label: "Private Wheelchair Transport", href: "/private-wheelchair-taxi-service/" },
  { label: "Northern Beaches Wheelchair Taxi", href: "/northern-beaches-wheelchair-taxi/" },
  { label: "Book Accessible Transport Online", href: "/wheelchair-taxi-booking/" },
];


export const footerLinks = [
  { label: "About Us", href: "/aboutus/" },
  { label: "Contact Us", href: "/contact-us/" },
  { label: "Blog", href: "/blog/" },
  { label: "Sydney Events", href: "/events/" },
  { label: "Privacy Policy", href: "/privacy-policy/" },
];
