const {make,ref}=require("./factory");
module.exports=make('College',{
 name:{type:String,required:true,trim:true,maxlength:160},
 code:{type:String,required:true,unique:true,uppercase:true,trim:true,match:/^[A-Z0-9_-]{3,12}$/},
 email:{type:String,lowercase:true,trim:true,default:''},phone:{type:String,default:''},address:{type:String,default:''},
 isActive:{type:Boolean,default:true},admin:ref('User')
});
