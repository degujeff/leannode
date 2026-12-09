const mongoose = require("mongoose");
const { Schema } = mongoose;

const userSchema = new Schema(
    {
    username: { type: String, trim: true },
    name: { type: String, trim: true },
    age: { type: Number },
    email: { type: String, trim: true, lowercase: true },
    phone: { type: String, trim: true },
    password: { type: String, required: true },
    isApproved: { type: Boolean, default: false }
},
{
    timestamps: true
}
);


module.exports = mongoose.model("User", userSchema);