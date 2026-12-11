const {make,ref}=require("./factory");
const bcrypt=require('bcryptjs');
module.exports=make('User',{
 name:{type:String,required:true,trim:true,maxlength:120},
 email:{type:String,required:true,lowercase:true,trim:true,match:/^\S+@\S+\.\S+$/},
 password:{type:String,required:true,minlength:8,select:false},
 role:{type:String,enum:['platform','college','faculty','student'],required:true},
 college:ref('College',{default:null}),
 phone:{type:String,default:'',maxlength:20},
 isActive:{type:Boolean,default:true},
 lastLogin:Date,
 passwordChangedAt:Date,
 resetTokenHash:{type:String,select:false},
 resetExpires:{type:Date,select:false}
},{indexes:[[{email:1,college:1},{unique:true}],[{college:1,role:1}]],setup:s=>{
s.pre('save',async function(){if(this.isModified('password')){this.password=await bcrypt.hash(this.password,12);if(!this.isNew)this.passwordChangedAt=new Date();}});
 s.set('toJSON',{transform:(d,o)=>{delete o.password;delete o.resetTokenHash;delete o.resetExpires;return o;}});
}});