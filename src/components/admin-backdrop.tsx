// Large soft patches in blue, white and grey. They overlap unevenly and drift at different speeds.
const clouds = [
  "top-[-25%] left-[-15%] h-[75%] w-[70%] bg-[#a9d3fb] [animation-duration:38s]",
  "top-[-15%] left-[38%] h-[45%] w-[50%] rotate-12 bg-white [animation-duration:46s] [animation-direction:alternate-reverse]",
  "top-[5%] right-[-20%] h-[60%] w-[55%] -rotate-12 bg-[#bfe0ff] [animation-duration:52s]",
  "top-[38%] left-[12%] h-[35%] w-[65%] -rotate-12 bg-white [animation-duration:41s] [animation-direction:alternate-reverse]",
  "bottom-[-20%] left-[-20%] h-[55%] w-[55%] rotate-6 bg-[#d5d9e0] [animation-duration:48s]",
  "right-[2%] bottom-[-30%] h-[65%] w-[60%] rotate-12 bg-[#a4cff9] [animation-duration:44s] [animation-direction:alternate-reverse]",
  "right-[-12%] bottom-[22%] h-[30%] w-[45%] rotate-6 bg-[#dde0e6] [animation-duration:56s]",
]

/** A slow, foggy mix of light blue, white and light grey, fixed behind the admin. */
export default function AdminBackdrop() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-[#eef4fb]"
    >
      {clouds.map((cloud) => (
        <div
          key={cloud}
          className={`absolute animate-cloud-drift rounded-[45%_55%_60%_40%/55%_40%_60%_45%] blur-[70px] ${cloud}`}
        />
      ))}
    </div>
  )
}
