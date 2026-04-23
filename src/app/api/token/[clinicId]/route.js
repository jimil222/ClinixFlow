import { connectDB } from "@/lib/db";
import Token from "@/models/Token";
import Clinic from "@/models/Clinic";

const getISTDayRangeInUTC = () => {
  const now = new Date();
  const istNowMillis = now.getTime() + (5.5 * 60 * 60 * 1000);
  const istNow = new Date(istNowMillis);

  const year = istNow.getUTCFullYear();
  const month = istNow.getUTCMonth();
  const date = istNow.getUTCDate();

  const startISTAsUTC = Date.UTC(year, month, date, 0, 0, 0, 0);
  const endISTAsUTC = Date.UTC(year, month, date, 23, 59, 59, 999);

  // Convert IST wall-time to real UTC timestamps
  return {
    startUTC: new Date(startISTAsUTC - (5.5 * 60 * 60 * 1000)),
    endUTC: new Date(endISTAsUTC - (5.5 * 60 * 60 * 1000))
  };
};

export async function GET(req, { params }) {
  await connectDB();

  const { clinicId } = await params;

  const tokens = await Token.find({
    clinicId,
    status: "waiting"
  }).sort({ tokenNumber: 1 });

  const current = await Token.findOne({
    clinicId,
    status: "called"
  }).sort({ tokenNumber: -1 });

  const { startUTC, endUTC } = getISTDayRangeInUTC();
  const treatedToday = await Token.countDocuments({
    clinicId,
    status: "completed",
    updatedAt: {
      $gte: startUTC,
      $lte: endUTC
    }
  });

  const clinic = await Clinic.findById(clinicId).select("queueOpen");

  return Response.json({
    tokens,
    currentToken: current ? current.tokenNumber : 0,
    treatedToday,
    queueOpen: clinic ? clinic.queueOpen : true
  });
}