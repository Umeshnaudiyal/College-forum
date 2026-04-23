import { INDIA_LOCATIONS } from "../constant/location.js";

export const getStates = (req, res) => {
  const states = INDIA_LOCATIONS.map((item) => item.state);
  res.json(states);
};

export const getDistricts = (req, res) => {
  const { state } = req.params;

  const stateData = INDIA_LOCATIONS.find((item) => item.state === state);

  res.json(stateData?.districts || []);
};
