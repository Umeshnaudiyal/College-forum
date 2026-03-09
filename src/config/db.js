import mongoose from "mongoose";

export default async function database() {
  try {
    mongoose.connect(
      "mongodb://cf_dbu:67h92y3f420c58@serpsuggest.com:27017/college_forum",
    );

    console.log("Connection to Moongose Server Established!");

    return mongoose.connection;
  } catch (error) {
    console.log("Error in establishing database connection!");
  }
}

//mongodb+srv://umeshnauriyal0007:3RdD5eET2e5ZayXY@cluster1.rzbkkpm.mongodb.net/?retryWrites=true&w=majority&appName=Cluster1
//mongodb://cf_dbu:67h92y3f420c58@serpsuggest.com:27017/college_forum
