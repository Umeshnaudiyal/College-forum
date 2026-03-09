// import { FACILITIES } from "../../config/facilitites";

import College from "../models/College";

College.pre("save", function (next) {
    if (Array.isArray(this.facilities)) {
        this.facilities = this.facilities.map((key) => {
            const facility = FACILITIES[key];
            if (!facility) {
                throw new Error(`Invalid facility: ${key}`);
            }
            return {
                name: key,
                icon: facility.icon,
                description: facility.description,
            };
        });
    }

    next();
});