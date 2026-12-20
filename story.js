import { dates } from "./data";
export async function exportStory(trip, photo, memory) {
  const canvas = document.createElement("canvas");
  canvas.width = 1080;
  canvas.height = 1920;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#f6f0e4";
  ctx.fillRect(0, 0, 1080, 1920);
  const image = new Image();
  image.src = photo || "./travel.png";
  await image.decode();
  if (!photo)
    ctx.drawImage(
      image,
      (trip.cover % 3) * 512,
      Math.floor(trip.cover / 3) * 512,
      512,
      512,
      0,
      0,
      1080,
      1080,
    );
  else {
    const side = Math.min(image.width, image.height);
    ctx.drawImage(
      image,
      (image.width - side) / 2,
      (image.height - side) / 2,
      side,
      side,
      0,
      0,
      1080,
      1080,
    );
  }
  ctx.fillStyle = "#ae3159";
  ctx.font = '800 40px "Plus Jakarta Sans Variable"';
  ctx.fillText("TRIP RECAP", 65, 1200);
  ctx.fillStyle = "#1e3a33";
  ctx.font = '800 80px "Plus Jakarta Sans Variable"';
  ctx.fillText(trip.name, 65, 1330, 940);
  ctx.font = '500 44px "Plus Jakarta Sans Variable"';
  ctx.fillText(dates(trip) + " · " + trip.place, 65, 1420, 940);
  let y = 1550,
    line = "";
  for (const word of memory.split(" ")) {
    if (ctx.measureText(line + word).width > 930) {
      ctx.fillText(line, 65, y, 940);
      line = "";
      y += 65;
    }
    if (y > 1745) {
      line = "…";
      break;
    }
    line += word + " ";
  }
  ctx.fillText(line, 65, y, 940);
  ctx.font = '800 45px "Plus Jakarta Sans Variable"';
  ctx.fillText("joliday", 65, 1850);
  const link = document.createElement("a");
  link.href = canvas.toDataURL();
  link.download = "joliday-story.png";
  link.click();
}
