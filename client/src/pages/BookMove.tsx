import { useState } from "react";
import { useForm, useFieldArray } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { insertMoveSchema } from "@shared/schema";
import { useCreateMove } from "@/hooks/use-moves";
import { useLocation } from "wouter";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ArrowLeft, Plus, Trash2, MapPin, Calendar as CalendarIcon, Package, DollarSign } from "lucide-react";
import { z } from "zod";

// Frontend schema that handles dates as strings for the input, then transforms
const formSchema = insertMoveSchema.extend({
  date: z.string().refine((val) => new Date(val) > new Date(), "Date must be in the future"),
  items: z.array(z.object({
    name: z.string().min(1, "Item name required"),
    quantity: z.number().min(1, "Quantity must be at least 1"),
  })).min(1, "Add at least one item"),
});

type BookingForm = z.infer<typeof formSchema>;

const STEPS = ["Locations", "Details", "Review"];

export default function BookMove() {
  const [step, setStep] = useState(0);
  const [, setLocation] = useLocation();
  const createMove = useCreateMove();

  const form = useForm<BookingForm>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      pickupAddress: "",
      dropoffAddress: "",
      date: "",
      items: [{ name: "", quantity: 1 }],
      price: 0,
    },
  });

  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: "items",
  });

  // Calculate estimated price
  const items = form.watch("items");
  const estimatedPrice = 5000 + (items.reduce((acc, item) => acc + (item.quantity * 1000), 0)); // Base $50 + $10/item

  const onSubmit = (data: BookingForm) => {
    // Inject calculated price and transform date
    createMove.mutate({
      ...data,
      date: new Date(data.date), // Convert string to Date object
      price: estimatedPrice,
    }, {
      onSuccess: () => setLocation("/dashboard"),
    });
  };

  const nextStep = async () => {
    let isValid = false;
    if (step === 0) isValid = await form.trigger(["pickupAddress", "dropoffAddress"]);
    if (step === 1) isValid = await form.trigger(["date", "items"]);
    
    if (isValid) setStep(s => s + 1);
  };

  return (
    <div className="min-h-screen bg-muted/20 py-12">
      <div className="max-w-3xl mx-auto px-4">
        {/* Header */}
        <div className="mb-8">
          <Button variant="ghost" className="mb-4 pl-0 hover:bg-transparent hover:text-primary" onClick={() => setLocation("/dashboard")}>
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Dashboard
          </Button>
          <h1 className="text-3xl font-display font-bold">Book a Move</h1>
        </div>

        {/* Progress Steps */}
        <div className="flex justify-between mb-8 relative">
          <div className="absolute top-1/2 left-0 right-0 h-0.5 bg-border -z-10 -translate-y-1/2" />
          {STEPS.map((label, i) => (
            <div key={label} className="flex flex-col items-center gap-2 bg-background px-2">
              <div 
                className={`
                  w-8 h-8 rounded-full flex items-center justify-center font-bold text-sm transition-all
                  ${step >= i ? "bg-primary text-primary-foreground scale-110" : "bg-muted text-muted-foreground border-2 border-border"}
                `}
              >
                {i + 1}
              </div>
              <span className={`text-xs font-medium ${step >= i ? "text-primary" : "text-muted-foreground"}`}>{label}</span>
            </div>
          ))}
        </div>

        <Card className="border-border shadow-lg">
          <CardContent className="p-6 sm:p-8">
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
                
                {/* Step 1: Locations */}
                {step === 0 && (
                  <div className="space-y-6 animate-in fade-in slide-in-from-right-4 duration-300">
                    <div className="space-y-4">
                      <div className="flex items-center gap-2 text-lg font-semibold border-b pb-2">
                        <MapPin className="w-5 h-5 text-primary" />
                        Locations
                      </div>
                      
                      <FormField
                        control={form.control}
                        name="pickupAddress"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Pickup Address</FormLabel>
                            <FormControl>
                              <Input placeholder="Enter pickup location" className="h-12 text-lg" {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={form.control}
                        name="dropoffAddress"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Dropoff Address</FormLabel>
                            <FormControl>
                              <Input placeholder="Enter destination" className="h-12 text-lg" {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>
                  </div>
                )}

                {/* Step 2: Date & Items */}
                {step === 1 && (
                  <div className="space-y-8 animate-in fade-in slide-in-from-right-4 duration-300">
                    <div className="space-y-4">
                      <div className="flex items-center gap-2 text-lg font-semibold border-b pb-2">
                        <CalendarIcon className="w-5 h-5 text-primary" />
                        Date & Time
                      </div>
                      <FormField
                        control={form.control}
                        name="date"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Preferred Move Date</FormLabel>
                            <FormControl>
                              <Input type="datetime-local" className="h-12" {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>

                    <div className="space-y-4">
                      <div className="flex items-center justify-between border-b pb-2">
                        <div className="flex items-center gap-2 text-lg font-semibold">
                          <Package className="w-5 h-5 text-primary" />
                          Inventory
                        </div>
                        <Button type="button" size="sm" onClick={() => append({ name: "", quantity: 1 })}>
                          <Plus className="w-4 h-4 mr-1" /> Add Item
                        </Button>
                      </div>

                      <div className="space-y-3">
                        {fields.map((field, index) => (
                          <div key={field.id} className="flex gap-3 items-start">
                            <FormField
                              control={form.control}
                              name={`items.${index}.quantity`}
                              render={({ field }) => (
                                <FormItem className="w-20">
                                  <FormControl>
                                    <Input 
                                      type="number" 
                                      min={1} 
                                      {...field} 
                                      onChange={e => field.onChange(parseInt(e.target.value))}
                                    />
                                  </FormControl>
                                </FormItem>
                              )}
                            />
                            <FormField
                              control={form.control}
                              name={`items.${index}.name`}
                              render={({ field }) => (
                                <FormItem className="flex-1">
                                  <FormControl>
                                    <Input placeholder="Item name (e.g. Sofa, Box)" {...field} />
                                  </FormControl>
                                  <FormMessage />
                                </FormItem>
                              )}
                            />
                            <Button 
                              type="button" 
                              variant="ghost" 
                              size="icon" 
                              className="text-muted-foreground hover:text-destructive"
                              onClick={() => remove(index)}
                              disabled={fields.length === 1}
                            >
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </div>
                        ))}
                      </div>
                      <FormMessage>{form.formState.errors.items?.root?.message}</FormMessage>
                    </div>
                  </div>
                )}

                {/* Step 3: Review */}
                {step === 2 && (
                  <div className="space-y-6 animate-in fade-in slide-in-from-right-4 duration-300">
                    <div className="bg-primary/5 p-6 rounded-2xl border border-primary/10">
                      <div className="flex items-center gap-3 text-2xl font-bold text-primary mb-2">
                        <DollarSign className="w-8 h-8" />
                        ${(estimatedPrice / 100).toFixed(2)}
                      </div>
                      <p className="text-muted-foreground">Estimated Total Price</p>
                    </div>

                    <div className="grid sm:grid-cols-2 gap-6">
                      <div className="space-y-2">
                        <span className="text-sm text-muted-foreground uppercase font-bold">From</span>
                        <p className="font-medium">{form.getValues("pickupAddress")}</p>
                      </div>
                      <div className="space-y-2">
                        <span className="text-sm text-muted-foreground uppercase font-bold">To</span>
                        <p className="font-medium">{form.getValues("dropoffAddress")}</p>
                      </div>
                      <div className="space-y-2">
                        <span className="text-sm text-muted-foreground uppercase font-bold">Date</span>
                        <p className="font-medium">{new Date(form.getValues("date")).toLocaleString()}</p>
                      </div>
                      <div className="space-y-2">
                        <span className="text-sm text-muted-foreground uppercase font-bold">Items</span>
                        <p className="font-medium">{fields.length} items to move</p>
                      </div>
                    </div>
                  </div>
                )}

                {/* Footer Actions */}
                <div className="flex justify-between pt-6 border-t">
                  <Button 
                    type="button" 
                    variant="outline" 
                    onClick={() => setStep(s => s - 1)}
                    disabled={step === 0}
                  >
                    Back
                  </Button>
                  
                  {step < 2 ? (
                    <Button type="button" onClick={nextStep}>
                      Next Step
                    </Button>
                  ) : (
                    <Button type="submit" size="lg" disabled={createMove.isPending} className="px-8">
                      {createMove.isPending ? "Booking..." : "Confirm Booking"}
                    </Button>
                  )}
                </div>

              </form>
            </Form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
